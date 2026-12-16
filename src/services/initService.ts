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
 * Recuperação em outro dispositivo/navegador usando o código de recuperação.
 *
 * F2: a resposta traz um código novo porque o código usado foi consumido.
 */
export async function recoverUser(recoveryCode: string): Promise<RecoverResponse> {
  return httpClient<RecoverResponse>('/api/users/recover', {
    method: 'POST',
    body: JSON.stringify({ recoveryCode }),
  });
}

/**
 * Renovação voluntária do código pelo Perfil.
 *
 * Exige o userId e o código atual. Nunca renova apenas com o userId.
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
