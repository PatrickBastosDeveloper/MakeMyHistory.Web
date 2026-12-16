export const RECOVERY_CODE_STORAGE_KEY = 'recoveryCode';
export const LEGACY_RECOVERY_BACKUP_CONFIRMED_KEY = 'hasConfirmedLegacyRecoveryBackup';

/**
 * Lê o código legado que já existia no navegador antes da F2.
 * Nenhum código novo é gravado por este módulo: a F2 mantém códigos
 * emitidos apenas em memória durante a exibição.
 */
export function readStoredRecoveryCode(storage: Storage): string | null {
  return storage.getItem(RECOVERY_CODE_STORAGE_KEY);
}

export function hasConfirmedLegacyRecoveryBackup(storage: Storage): boolean {
  return storage.getItem(LEGACY_RECOVERY_BACKUP_CONFIRMED_KEY) === 'true';
}

export function markLegacyRecoveryBackupConfirmed(storage: Storage): void {
  storage.setItem(LEGACY_RECOVERY_BACKUP_CONFIRMED_KEY, 'true');
}

export function removeStoredRecoveryCode(storage: Storage): void {
  storage.removeItem(RECOVERY_CODE_STORAGE_KEY);
}

/**
 * Remove o código legado somente depois que o usuário confirmou a guarda.
 * A confirmação e a remoção são sempre explícitas, nunca automáticas.
 */
export function confirmLegacyRecoveryBackup(storage: Storage): void {
  markLegacyRecoveryBackupConfirmed(storage);
  removeStoredRecoveryCode(storage);
}

export function persistUserId(storage: Storage, userId: string): void {
  storage.setItem('userId', userId);
}
