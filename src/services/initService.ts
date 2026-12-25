import { httpClient } from './httpClient';

type InitResponse = {
  userId: string;
  recoveryCode: string;
  recoveryCodeGeneratedAtUtc?: string | null;
  recoveryCodeExpiresAtUtc?: string | null;
};

type ResumeResponse = {
  userId: string;
  exists: boolean;
  recoveryCodeGeneratedAtUtc?: string | null;
  recoveryCodeExpiresAtUtc?: string | null;
};

export type RecoverResponse = {
  userId: string;
  recoveryCode: string;
  recoveryCodeGeneratedAtUtc?: string | null;
  recoveryCodeExpiresAtUtc?: string | null;
};

export type RenewalResponse = {
  userId: string;
  recoveryCode: string;
  recoveryCodeGeneratedAtUtc: string;
  recoveryCodeExpiresAtUtc: string;
};

/**
 * F2.2 — fase A: entrega o código substituto, mas não o torna ativo.
 * A credencial atual continua válida até a ativação explícita.
 */
export type PreparedRecoveryCode = {
  userId: string;
  operationId: string;
  activationCapability: string;
  recoveryCode: string;
  recoveryCodeGeneratedAtUtc: string;
  recoveryCodeExpiresAtUtc: string;
  operationExpiresAtUtc: string;
};

/**
 * F2.2 — fase B: ativa a operação preparada. A resposta nunca contém código.
 */
export type ActivateRecoveryCodeResponse = {
  userId: string;
  operationId: string;
  alreadyActivated: boolean;
  recoveryCodeGeneratedAtUtc: string;
  recoveryCodeExpiresAtUtc: string;
};

/**
 * Cria uma conta anônima nova.
 *
 * F0: não envia o userId do dispositivo. A criação é responsabilidade exclusiva
 * do servidor; uma conta existente nunca é reentregue por este endpoint.
 */
export async function initUser(): Promise<InitResponse> {
  return httpClient<InitResponse>('/api/users/init', {
    method: 'POST',
  });
}

/**
 * Retomada local: confirma que a conta guardada no dispositivo ainda existe.
 * Não cria conta e não devolve o código de recuperação.
 */
export async function resumeUser(userId: string): Promise<ResumeResponse> {
  return httpClient<ResumeResponse>('/api/users/resume', {
    method: 'POST',
    userId,
  });
}

/**
 * Recuperação legada (F1) — mantida durante o rollout. O novo fluxo F2.2 usa
 * prepareRecovery + activatePreparedRecoveryCode para evitar perda da resposta.
 */
export async function recoverUser(recoveryCode: string): Promise<RecoverResponse> {
  return httpClient<RecoverResponse>('/api/users/recover', {
    method: 'POST',
    body: JSON.stringify({ recoveryCode }),
  });
}

/**
 * Renovação legada (F1) — mantida durante o rollout.
 */
export async function renewRecoveryCode(
  userId: string,
  currentRecoveryCode: string,
): Promise<RenewalResponse> {
  return httpClient<RenewalResponse>('/api/users/recovery-code/renew', {
    method: 'POST',
    userId,
    body: JSON.stringify({ userId, currentRecoveryCode }),
  });
}

/**
 * F2.2 — fase A da recuperação em outro dispositivo.
 * Não consome o código atual; devolve o substituto para exibição/guarda.
 */
export async function prepareRecovery(
  recoveryCode: string,
): Promise<PreparedRecoveryCode> {
  return httpClient<PreparedRecoveryCode>('/api/users/recover/prepare', {
    method: 'POST',
    body: JSON.stringify({ recoveryCode }),
  });
}

/**
 * F2.2 — fase A da renovação pelo Perfil. Exige userId + código atual.
 */
export async function prepareRenewal(
  userId: string,
  currentRecoveryCode: string,
): Promise<PreparedRecoveryCode> {
  return httpClient<PreparedRecoveryCode>('/api/users/recovery-code/renew/prepare', {
    method: 'POST',
    userId,
    body: JSON.stringify({ userId, currentRecoveryCode }),
  });
}

/**
 * F2.2 — fase B: confirma a guarda e ativa o código já exibido.
 * Idempotente: repetir a mesma ativação não rotaciona novamente.
 */
export async function activateRecoveryCode(
  userId: string,
  operationId: string,
  activationCapability: string,
): Promise<ActivateRecoveryCodeResponse> {
  return httpClient<ActivateRecoveryCodeResponse>('/api/users/recovery-code/activate', {
    method: 'POST',
    userId,
    body: JSON.stringify({ userId, operationId, activationCapability }),
  });
}
