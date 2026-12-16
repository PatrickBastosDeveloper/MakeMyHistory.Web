import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGACY_RECOVERY_BACKUP_CONFIRMED_KEY,
  RECOVERY_CODE_STORAGE_KEY,
  confirmLegacyRecoveryBackup,
  hasConfirmedLegacyRecoveryBackup,
  persistUserId,
  readStoredRecoveryCode,
  removeStoredRecoveryCode,
} from '../../src/lib/recoveryCodeStorage/index.ts';

class MemoryStorage {
  private values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

test('código legado não é removido antes da confirmação', () => {
  const storage = new MemoryStorage();
  storage.setItem(RECOVERY_CODE_STORAGE_KEY, 'MH-LEGAC');

  assert.equal(readStoredRecoveryCode(storage as unknown as Storage), 'MH-LEGAC');
  assert.equal(hasConfirmedLegacyRecoveryBackup(storage as unknown as Storage), false);
  assert.equal(readStoredRecoveryCode(storage as unknown as Storage), 'MH-LEGAC');
});

test('confirmação remove somente depois de marcar a guarda', () => {
  const storage = new MemoryStorage();
  storage.setItem(RECOVERY_CODE_STORAGE_KEY, 'MH-LEGAC');

  confirmLegacyRecoveryBackup(storage as unknown as Storage);

  assert.equal(storage.getItem(LEGACY_RECOVERY_BACKUP_CONFIRMED_KEY), 'true');
  assert.equal(storage.getItem(RECOVERY_CODE_STORAGE_KEY), null);
});

test('após confirmação, uma nova leitura não ressuscita o código legado', () => {
  const storage = new MemoryStorage();
  storage.setItem(RECOVERY_CODE_STORAGE_KEY, 'MH-LEGAC');
  confirmLegacyRecoveryBackup(storage as unknown as Storage);

  assert.equal(hasConfirmedLegacyRecoveryBackup(storage as unknown as Storage), true);
  removeStoredRecoveryCode(storage as unknown as Storage);
  assert.equal(readStoredRecoveryCode(storage as unknown as Storage), null);
});

test('persistUserId grava somente o identificador da conta', () => {
  const storage = new MemoryStorage();
  persistUserId(storage as unknown as Storage, 'user-1');

  assert.equal(storage.getItem('userId'), 'user-1');
  assert.equal(storage.getItem(RECOVERY_CODE_STORAGE_KEY), null);
});
