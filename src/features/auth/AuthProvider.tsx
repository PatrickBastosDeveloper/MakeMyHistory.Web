import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  initUser,
  recoverUser,
  resumeUser,
  renewRecoveryCode as renewRecoveryCodeRequest,
} from '../../services/initService';
import type { RecoverResponse } from '../../services/initService';
import {
  confirmLegacyRecoveryBackup,
  hasConfirmedLegacyRecoveryBackup,
  persistUserId,
  readStoredRecoveryCode,
  removeStoredRecoveryCode,
} from '../../lib/recoveryCodeStorage';

const USER_ID_STORAGE_KEY = 'userId';
const HAS_SEEN_RECOVERY_KEY = 'hasSeenRecoveryCode';
const RECOVERY_CODE_GENERATED_AT_STORAGE_KEY = 'recoveryCodeGeneratedAtUtc';
const RECOVERY_CODE_EXPIRES_AT_STORAGE_KEY = 'recoveryCodeExpiresAtUtc';

type AuthContextValue = {
  userId: string;
  isReady: boolean;
  /** Código emitido nesta sessão (memória apenas); nunca persistido na F2. */
  recoveryCode: string | null;
  /** Código legado ainda preservado no navegador aguardando confirmação de guarda. */
  legacyRecoveryCode: string | null;
  recoveryCodeGeneratedAtUtc: string | null;
  recoveryCodeExpiresAtUtc: string | null;
  showRecoveryBanner: boolean;
  dismissRecoveryBanner: () => void;
  confirmLegacyRecoveryCodeBackup: () => void;
  clearRecoveryCode: () => void;
  recoverAccount: (code: string) => Promise<RecoverResponse>;
  renewRecoveryCode: (currentRecoveryCode: string) => Promise<RecoverResponse>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getStoredUserId() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(USER_ID_STORAGE_KEY);
}

function storeRecoveryLifecycle(
  generatedAtUtc: string | null | undefined,
  expiresAtUtc: string | null | undefined,
) {
  if (generatedAtUtc) {
    window.localStorage.setItem(RECOVERY_CODE_GENERATED_AT_STORAGE_KEY, generatedAtUtc);
  } else {
    window.localStorage.removeItem(RECOVERY_CODE_GENERATED_AT_STORAGE_KEY);
  }

  if (expiresAtUtc) {
    window.localStorage.setItem(RECOVERY_CODE_EXPIRES_AT_STORAGE_KEY, expiresAtUtc);
  } else {
    window.localStorage.removeItem(RECOVERY_CODE_EXPIRES_AT_STORAGE_KEY);
  }
}

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [userId, setUserId] = useState('');
  const [isReady, setIsReady] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [legacyRecoveryCode, setLegacyRecoveryCode] = useState<string | null>(null);
  const [recoveryCodeGeneratedAtUtc, setRecoveryCodeGeneratedAtUtc] = useState<string | null>(null);
  const [recoveryCodeExpiresAtUtc, setRecoveryCodeExpiresAtUtc] = useState<string | null>(null);
  const [showRecoveryBanner, setShowRecoveryBanner] = useState(false);

  const loadLegacyRecoveryCode = useCallback(() => {
    if (hasConfirmedLegacyRecoveryBackup(window.localStorage)) {
      removeStoredRecoveryCode(window.localStorage);
      setLegacyRecoveryCode(null);
      return null;
    }

    const stored = readStoredRecoveryCode(window.localStorage);
    setLegacyRecoveryCode(stored);
    return stored;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const storedUserId = getStoredUserId();
      loadLegacyRecoveryCode();

      try {
        if (storedUserId) {
          // Retomada local: a conta já existe no servidor e o dispositivo já
          // tem os dados. Não cria conta e não pede o código de novo.
          const resume = await resumeUser(storedUserId);

          if (resume.exists) {
            if (!cancelled) {
              setUserId(resume.userId);
              // F2: código nunca vem no resume. Só o legado preservado pode
              // existir localmente, aguardando confirmação de guarda.
              setRecoveryCode(null);
              setRecoveryCodeGeneratedAtUtc(
                resume.recoveryCodeGeneratedAtUtc
                  ?? window.localStorage.getItem(RECOVERY_CODE_GENERATED_AT_STORAGE_KEY),
              );
              setRecoveryCodeExpiresAtUtc(
                resume.recoveryCodeExpiresAtUtc
                  ?? window.localStorage.getItem(RECOVERY_CODE_EXPIRES_AT_STORAGE_KEY),
              );
              setIsReady(true);
            }
            return;
          }
        }

        // Criação: o código F2 fica somente em memória e é exibido uma vez.
        const response = await initUser();
        persistUserId(window.localStorage, response.userId);
        storeRecoveryLifecycle(
          response.recoveryCodeGeneratedAtUtc,
          response.recoveryCodeExpiresAtUtc,
        );

        if (!cancelled) {
          setUserId(response.userId);
          setRecoveryCode(response.recoveryCode);
          setRecoveryCodeGeneratedAtUtc(response.recoveryCodeGeneratedAtUtc ?? null);
          setRecoveryCodeExpiresAtUtc(response.recoveryCodeExpiresAtUtc ?? null);
          setIsReady(true);

          const hasSeen = window.localStorage.getItem(HAS_SEEN_RECOVERY_KEY);
          if (!hasSeen) {
            setShowRecoveryBanner(true);
          }
        }
      } catch {
        // Sem fallback com UUID local: um GUID inventado não existe no servidor
        // e transforma qualquer salvamento em erro 500. Em F0, erro de rede não
        // vira identidade — o app mostra o estado de erro/recarregar.
        if (!cancelled) {
          setUserId('');
          setRecoveryCode(null);
          setRecoveryCodeGeneratedAtUtc(null);
          setRecoveryCodeExpiresAtUtc(null);
          setIsReady(true);
        }
      }
    }

    init();
    return () => { cancelled = true; };
  }, [loadLegacyRecoveryCode]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== USER_ID_STORAGE_KEY) return;
      if (event.newValue) setUserId(event.newValue);
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const dismissRecoveryBanner = useCallback(() => {
    setShowRecoveryBanner(false);
    window.localStorage.setItem(HAS_SEEN_RECOVERY_KEY, 'true');
    // O código novo não é mais necessário após a confirmação de guarda.
    setRecoveryCode(null);
  }, []);

  const confirmLegacyRecoveryCodeBackup = useCallback(() => {
    confirmLegacyRecoveryBackup(window.localStorage);
    setLegacyRecoveryCode(null);
  }, []);

  const clearRecoveryCode = useCallback(() => {
    setRecoveryCode(null);
  }, []);

  const applyIssuedRecoveryCode = useCallback((
    newUserId: string,
    newRecoveryCode: string,
    generatedAtUtc: string | null | undefined,
    expiresAtUtc: string | null | undefined,
  ) => {
    persistUserId(window.localStorage, newUserId);
    // F2: nunca persistir o código emitido. Ele existe só em memória e é
    // limpo após a confirmação de guarda ou ao sair do fluxo.
    storeRecoveryLifecycle(generatedAtUtc, expiresAtUtc);
    setUserId(newUserId);
    setRecoveryCode(newRecoveryCode);
    setLegacyRecoveryCode(null);
    setRecoveryCodeGeneratedAtUtc(generatedAtUtc ?? null);
    setRecoveryCodeExpiresAtUtc(expiresAtUtc ?? null);
  }, []);

  const recoverAccount = useCallback(async (code: string) => {
    const response = await recoverUser(code);
    applyIssuedRecoveryCode(
      response.userId,
      response.recoveryCode,
      response.recoveryCodeGeneratedAtUtc,
      response.recoveryCodeExpiresAtUtc,
    );
    // F2: o código anterior foi consumido. O RecoverModal exibe o novo código
    // antes de concluir, sem sobrepor o onboarding de primeiro uso.
    return response;
  }, [applyIssuedRecoveryCode]);

  const renewRecoveryCode = useCallback(async (currentRecoveryCode: string) => {
    if (!userId) {
      throw new Error('Conta não identificada.');
    }

    const response = await renewRecoveryCodeRequest(userId, currentRecoveryCode);
    applyIssuedRecoveryCode(
      response.userId,
      response.recoveryCode,
      response.recoveryCodeGeneratedAtUtc,
      response.recoveryCodeExpiresAtUtc,
    );
    return response;
  }, [applyIssuedRecoveryCode, userId]);

  const value = useMemo(
    () => ({
      userId,
      isReady,
      recoveryCode,
      legacyRecoveryCode,
      recoveryCodeGeneratedAtUtc,
      recoveryCodeExpiresAtUtc,
      showRecoveryBanner,
      dismissRecoveryBanner,
      confirmLegacyRecoveryCodeBackup,
      clearRecoveryCode,
      recoverAccount,
      renewRecoveryCode,
    }),
    [
      isReady,
      userId,
      recoveryCode,
      legacyRecoveryCode,
      recoveryCodeGeneratedAtUtc,
      recoveryCodeExpiresAtUtc,
      showRecoveryBanner,
      dismissRecoveryBanner,
      confirmLegacyRecoveryCodeBackup,
      clearRecoveryCode,
      recoverAccount,
      renewRecoveryCode,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider.');
  return context;
}
