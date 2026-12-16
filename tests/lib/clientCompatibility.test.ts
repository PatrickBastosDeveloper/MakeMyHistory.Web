import '../helpers/registerTsHooks.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLIENT_CONTRACT_VERSION,
  CLIENT_UPGRADE_REQUIRED_CODE,
  CLIENT_UPGRADE_REQUIRED_MESSAGE,
  CLIENT_VERSION_HEADER,
} from '../../src/lib/clientVersion.ts';
import {
  createClientUpgradeRequiredError,
  isClientUpgradeRequired,
} from '../../src/lib/clientCompatibility.ts';
import { reloadForUpdate } from '../../src/lib/reloadForUpdate.ts';

test('cliente declara versão de contrato 2 no header esperado', () => {
  assert.equal(CLIENT_CONTRACT_VERSION, '2');
  assert.equal(CLIENT_VERSION_HEADER, 'X-MMH-Client-Version');
});

test('erro 426 é reconhecido como necessidade de atualização', () => {
  const error = createClientUpgradeRequiredError(CLIENT_UPGRADE_REQUIRED_MESSAGE);
  assert.equal(isClientUpgradeRequired(error), true);
  assert.equal(isClientUpgradeRequired({ code: '426', message: 'x' }), true);
  assert.equal(isClientUpgradeRequired({ code: CLIENT_UPGRADE_REQUIRED_CODE, message: 'x' }), true);
});

test('erro comum não é tratado como atualização obrigatória', () => {
  assert.equal(isClientUpgradeRequired({ code: '400', message: 'Código inválido.' }), false);
  assert.equal(isClientUpgradeRequired(null), false);
  assert.equal(isClientUpgradeRequired('erro'), false);
});

test('reloadForUpdate atualiza o service worker antes de recarregar', async () => {
  const events: string[] = [];
  const originalWindow = (globalThis as { window?: unknown }).window;
  const originalNavigator = (globalThis as { navigator?: unknown }).navigator;

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { location: { reload: () => events.push('reload') } },
  });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      serviceWorker: {
        getRegistration: async () => ({
          update: async () => events.push('sw-update'),
        }),
      },
    },
  });

  try {
    await reloadForUpdate();
    assert.deepEqual(events, ['sw-update', 'reload']);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: originalWindow });
    }

    if (originalNavigator === undefined) {
      delete (globalThis as { navigator?: unknown }).navigator;
    } else {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: originalNavigator });
    }
  }
});
