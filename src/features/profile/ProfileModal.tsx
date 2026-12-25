import { useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { RecoveryCodePreparedModal } from '../auth/RecoveryCodePreparedModal';
import type { PreparedRecoverySession } from '../auth/AuthProvider';
import { CLIENT_UPGRADE_REQUIRED_MESSAGE } from '../../lib/clientVersion';
import { isClientUpgradeRequired } from '../../lib/clientCompatibility';
import { reloadForUpdate } from '../../lib/reloadForUpdate';

type ProfileModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { name: string; birthDate: string }) => void;
  profile: { name?: string | null; birthDate?: string | null } | null | undefined;
  isSaving: boolean;
  /** Código emitido nesta sessão (memória); null após confirmar guarda. */
  recoveryCode: string | null;
  recoveryCodeGeneratedAtUtc: string | null;
  recoveryCodeExpiresAtUtc: string | null;
  onRecoverAccount: () => void;
  onPrepareRenewal: (currentRecoveryCode: string) => Promise<PreparedRecoverySession>;
  onActivatePrepared: (prepared: PreparedRecoverySession) => Promise<void>;
};

type ValidationErrors = {
  name?: string;
  birthDate?: string;
  renewal?: string;
};

export function ProfileModal({
  isOpen,
  onClose,
  onSave,
  profile,
  isSaving,
  recoveryCode,
  recoveryCodeGeneratedAtUtc,
  recoveryCodeExpiresAtUtc,
  onRecoverAccount,
  onPrepareRenewal,
  onActivatePrepared,
}: ProfileModalProps) {
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isRenewing, setIsRenewing] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [prepared, setPrepared] = useState<PreparedRecoverySession | null>(null);
  const [renewalCodeInput, setRenewalCodeInput] = useState('');
  const [renewalUpgradeRequired, setRenewalUpgradeRequired] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(profile?.name ?? '');
      setBirthDate(profile?.birthDate ?? '');
      setErrors({});
      setIsRenewing(false);
      setIsActivating(false);
      setPrepared(null);
      setRenewalCodeInput('');
      setRenewalUpgradeRequired(false);
    }
  }, [isOpen, profile]);

  const validate = useCallback((): ValidationErrors => {
    const errs: ValidationErrors = {};
    if (!name.trim()) errs.name = 'Nome é obrigatório.';
    if (!birthDate) errs.birthDate = 'Data de nascimento é obrigatória.';
    else {
      const d = new Date(birthDate + 'T00:00:00');
      if (isNaN(d.getTime())) errs.birthDate = 'Data inválida.';
      else {
        const min = new Date('1900-01-01T00:00:00');
        const today = new Date();
        today.setHours(23, 59, 59, 999);
        if (d < min) errs.birthDate = 'Data deve ser a partir de 01/01/1900.';
        else if (d > today) errs.birthDate = 'Data não pode ser futura.';
      }
    }
    return errs;
  }, [name, birthDate]);

  const handleSave = useCallback(() => {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    const apiDate = birthDate ? new Date(birthDate + 'T00:00:00').toISOString().split('T')[0] : '';
    if (!apiDate) return;
    onSave({ name: name.trim(), birthDate: apiDate });
  }, [name, birthDate, validate, onSave]);

  const handleRenew = useCallback(async () => {
    const currentCode = recoveryCode ?? renewalCodeInput.trim();
    if (!currentCode) {
      setErrors((prev) => ({ ...prev, renewal: 'Informe o código atual para renovar.' }));
      return;
    }

    setIsRenewing(true);
    setErrors((prev) => ({ ...prev, renewal: undefined }));

    try {
      // F2.2: fase A. O código atual continua válido até a confirmação.
      const preparedSession = await onPrepareRenewal(currentCode);
      setPrepared(preparedSession);
      setRenewalCodeInput('');
    } catch (error: unknown) {
      const message =
        error && typeof error === 'object' && 'message' in error
          ? (error as { message: string }).message
          : 'Não foi possível renovar o código.';

      if (isClientUpgradeRequired(error)) {
        // Não repetir a operação automaticamente: uma renovação mal-sucedida
        // precisa de uma nova ação explícita do usuário depois de atualizar.
        setRenewalUpgradeRequired(true);
        setErrors((prev) => ({
          ...prev,
          renewal: message || CLIENT_UPGRADE_REQUIRED_MESSAGE,
        }));
      } else {
        setErrors((prev) => ({ ...prev, renewal: message }));
      }
    } finally {
      setIsRenewing(false);
    }
  }, [onPrepareRenewal, recoveryCode, renewalCodeInput]);

  const handleActivatePrepared = useCallback(async () => {
    if (!prepared) return;

    setIsActivating(true);
    setErrors((prev) => ({ ...prev, renewal: undefined }));

    try {
      // F2.2: fase B. O código antigo só é substituído após a confirmação.
      await onActivatePrepared(prepared);
      setPrepared(null);
      onClose();
    } catch (error: unknown) {
      const message =
        error && typeof error === 'object' && 'message' in error
          ? (error as { message: string }).message
          : 'Não foi possível ativar o novo código. Tente novamente.';
      setErrors((prev) => ({ ...prev, renewal: message }));
    } finally {
      setIsActivating(false);
    }
  }, [onActivatePrepared, onClose, prepared]);

  if (!isOpen) return null;

  const canSave = name.trim().length > 0 && birthDate.length > 0 && !isSaving;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Seu Perfil"
      >
        <div className="modal__header">
          <h2 className="modal__title">Seu Perfil</h2>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Fechar">✕</button>
        </div>
        <div className="modal__body">
          <div className="input-field">
            <label className="input-field__label" htmlFor="profile-name">Nome</label>
            <input
              id="profile-name"
              className={`input${errors.name ? ' input--invalid' : ''}`}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Seu nome"
              maxLength={120}
            />
            {errors.name ? <span className="date-value-error">{errors.name}</span> : null}
          </div>
          <div className="input-field">
            <label className="input-field__label" htmlFor="profile-birth">Data de nascimento</label>
            <input
              id="profile-birth"
              className={`input${errors.birthDate ? ' input--invalid' : ''}`}
              type="date"
              value={birthDate}
              onChange={(e) => {
                setBirthDate(e.target.value);
                setErrors((prev) => ({ ...prev, birthDate: undefined }));
              }}
              min="1900-01-01"
              max={new Date().toISOString().split('T')[0]}
            />
            {errors.birthDate ? <span className="date-value-error">{errors.birthDate}</span> : null}
          </div>

          <hr className="profile-divider" />

          <div className="security-section">
            <h3 className="security-section__title">🔑 Código de recuperação</h3>

            {recoveryCode ? (
              <>
                <p className="security-section__meta">
                  Este código foi emitido agora e está disponível apenas até você confirmar a guarda.
                </p>
                <div className="recovery-code-display" style={{ marginBottom: '0.75rem' }}>
                  <code className="recovery-code-display__code">{recoveryCode}</code>
                </div>
              </>
            ) : null}

            {recoveryCodeGeneratedAtUtc ? (
              <p className="security-section__meta">
                Gerado em {formatDate(recoveryCodeGeneratedAtUtc)}.
              </p>
            ) : null}

            {recoveryCodeExpiresAtUtc ? (
              <p className="security-section__meta">
                Válido até {formatDate(recoveryCodeExpiresAtUtc)}.
              </p>
            ) : (
              <p className="security-section__meta">
                Código legado sem prazo de expiração.
              </p>
            )}

            {!recoveryCode ? (
              <label className="input-field" style={{ marginTop: '0.75rem' }}>
                <span className="input-field__label">Código atual para renovar</span>
                <input
                  className="input"
                  type="text"
                  value={renewalCodeInput}
                  onChange={(e) => {
                    setRenewalCodeInput(e.target.value.toUpperCase());
                    setErrors((prev) => ({ ...prev, renewal: undefined }));
                  }}
                  placeholder="MH-XXXX-XXXX-XXXX-XXXX"
                  autoComplete="off"
                />
              </label>
            ) : null}

            <div className="security-section__actions">
              <Button
                type="button"
                variant="ghost"
                onClick={handleRenew}
                disabled={isRenewing || (!recoveryCode && !renewalCodeInput.trim())}
              >
                {isRenewing ? 'Renovando...' : 'Renovar código'}
              </Button>
            </div>

            {renewalUpgradeRequired ? (
              <>
                <p className="input-error">{errors.renewal}</p>
                <p className="security-section__meta">
                  Seu código continua protegido e não foi alterado. Atualize o
                  aplicativo para concluir a renovação com segurança.
                </p>
                <Button
                  type="button"
                  onClick={() => { void reloadForUpdate(); }}
                >
                  Atualizar aplicativo
                </Button>
              </>
            ) : (
              <>
                {errors.renewal ? <p className="input-error">{errors.renewal}</p> : null}

                <Button
                  type="button"
                  variant="ghost"
                  onClick={onRecoverAccount}
                >
                  ↺ Recuperar conta
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="modal__footer">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSaving}>Cancelar</Button>
          <Button type="button" disabled={!canSave} onClick={handleSave}>
            {isSaving ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </div>

      {prepared ? (
        <RecoveryCodePreparedModal
          recoveryCode={prepared.recoveryCode}
          expiresAtUtc={prepared.recoveryCodeExpiresAtUtc}
          description="Copie e guarde o novo código em um lugar seguro. Ele só será ativado depois da sua confirmação; até lá, o código atual continua válido."
          warning="Não recarregue nem feche esta tela antes de concluir."
          error={errors.renewal}
          isActivating={isActivating}
          onActivate={() => { void handleActivatePrepared(); }}
        />
      ) : null}
    </div>
  );
}

function formatDate(isoDate: string) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
