import type { AppError } from '../types/app';
import { CLIENT_CONTRACT_VERSION, CLIENT_VERSION_HEADER } from '../lib/clientVersion';
import { createClientUpgradeRequiredError } from '../lib/clientCompatibility';

// `import.meta.env` só existe sob o Vite; o encadeamento opcional mantém o módulo
// importável em outros ambientes (ex.: testes automatizados rodando no Node).
const baseUrl = (import.meta.env?.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';

export type RequestOptions = RequestInit & {
  authToken?: string;
  userId?: string;
};

export async function httpClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.authToken) {
    headers.set('Authorization', `Bearer ${options.authToken}`);
  }

  if (options.userId) {
    headers.set('X-User-Id', options.userId);
  }

  // F2: toda operação declara a versão do contrato do cliente. O backend
  // bloqueia recuperação/renovação antes de consumir o código quando o
  // cliente não consegue tratar o substituto.
  if (!headers.has(CLIENT_VERSION_HEADER)) {
    headers.set(CLIENT_VERSION_HEADER, CLIENT_CONTRACT_VERSION);
  }

  if (import.meta.env?.DEV && (path.startsWith('/api/memories') || path.startsWith('/api/stories/me'))) {
    // eslint-disable-next-line no-console
    console.debug(`[api] path=${path} baseUrl=${baseUrl} userId=${options.userId ?? ''}`);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    // Nunca servir respostas de API a partir do cache HTTP: a história/memórias
    // mais recentes devem ser sempre buscadas na rede (sem hard refresh).
    cache: options.cache ?? 'no-store',
    headers,
  });

  if (!response.ok) {
    const message = await readErrorMessage(response);

    if (response.status === 426) {
      throw createClientUpgradeRequiredError(message);
    }

    const error: AppError = {
      message,
      code: String(response.status),
    };

    throw error;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

async function readErrorMessage(response: Response): Promise<string> {
  const contentType = response.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    const payload: unknown = await response.json();

    // Backend retorna { error: "mensagem" }, AppError tem message
    if (typeof payload === 'object' && payload !== null) {
      const obj = payload as Record<string, unknown>;
      if (typeof obj.error === 'string') {
        return obj.error;
      }
      if (typeof obj.message === 'string') {
        return obj.message;
      }
    }
  }

  return 'Ocorreu um erro inesperado. Verifique os dados e tente novamente.';
}
