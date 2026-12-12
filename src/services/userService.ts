import { httpClient } from './httpClient';
import { buildSaveProfilePayload } from '../lib/profile';

type ProfileResponse = {
  name?: string | null;
  birthDate?: string | null;
};

export async function getProfile(userId: string): Promise<ProfileResponse | null> {
  try {
    const raw = await httpClient<ProfileResponse>('/api/profile', { userId });
    if (!raw.name) return null;
    return raw;
  } catch (err: unknown) {
    const appErr = err as { code?: string };
    if (appErr.code === '404') return null;
    throw err;
  }
}

export function saveProfile(userId: string, data: { name: string; birthDate: string }) {
  // O `userId` vai só no header (ver buildSaveProfilePayload).
  const payload = buildSaveProfilePayload(data);
  return httpClient<ProfileResponse>('/api/profile', {
    method: 'PUT',
    userId,
    body: JSON.stringify(payload),
  });
}
