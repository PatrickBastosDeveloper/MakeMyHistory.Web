import { httpClient } from './httpClient';

type InitResponse = {
  userId: string;
  recoveryCode: string;
};

type ResumeResponse = {
  userId: string;
  exists: boolean;
};

type RecoverResponse = {
  userId: string;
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
 */
export async function recoverUser(recoveryCode: string): Promise<RecoverResponse> {
  return httpClient<RecoverResponse>('/api/users/recover', {
    method: 'POST',
    body: JSON.stringify({ recoveryCode }),
  });
}
