import '../helpers/registerTsHooks.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  activateRecoveryCode,
  initUser,
  prepareRecovery,
  prepareRenewal,
  recoverUser,
  renewRecoveryCode,
  resumeUser,
} from '../../src/services/initService.ts';
import { isClientUpgradeRequired } from '../../src/lib/clientCompatibility.ts';

type FetchCall = { url: string; init: RequestInit };

function stubFetch(payload: unknown): { calls: FetchCall[]; restore: () => void } {
  const original = globalThis.fetch;
  const calls: FetchCall[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init: init ?? {} });
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  return {
    calls,
    restore: () => {
      globalThis.fetch = original;
    },
  };
}

function readJsonBody(init: RequestInit) {
  return JSON.parse(String(init.body));
}

test('initUser cria conta no endpoint correto sem enviar userId local', async () => {
  const stub = stubFetch({
    userId: 'user-1',
    recoveryCode: 'MH-NEW1',
    recoveryCodeGeneratedAtUtc: '2026-12-14T12:00:00Z',
    recoveryCodeExpiresAtUtc: '2027-03-14T12:00:00Z',
  });

  try {
    const response = await initUser();

    assert.equal(stub.calls[0].url, '/api/users/init');
    assert.equal(stub.calls[0].init.method, 'POST');
    assert.equal(stub.calls[0].init.body, undefined);
    assert.equal(response.recoveryCode, 'MH-NEW1');
    assert.equal(response.recoveryCodeExpiresAtUtc, '2027-03-14T12:00:00Z');
  } finally {
    stub.restore();
  }
});

test('resumeUser confirma a conta pelo header X-User-Id e nunca devolve código', async () => {
  const stub = stubFetch({
    userId: 'user-1',
    exists: true,
    recoveryCodeGeneratedAtUtc: '2026-12-14T12:00:00Z',
    recoveryCodeExpiresAtUtc: '2027-03-14T12:00:00Z',
  });

  try {
    const response = await resumeUser('user-1');

    assert.equal(stub.calls[0].url, '/api/users/resume');
    const headers = new Headers(stub.calls[0].init.headers);
    assert.equal(headers.get('X-User-Id'), 'user-1');
    assert.equal(response.exists, true);
    assert.equal('recoveryCode' in response, false);
  } finally {
    stub.restore();
  }
});

test('recoverUser envia somente o código e recebe o código substituto', async () => {
  const stub = stubFetch({
    userId: 'user-1',
    recoveryCode: 'MH-ROTATED',
    recoveryCodeGeneratedAtUtc: '2026-12-14T12:00:00Z',
    recoveryCodeExpiresAtUtc: '2027-03-14T12:00:00Z',
  });

  try {
    const response = await recoverUser('MH-OLD1');

    assert.equal(stub.calls[0].url, '/api/users/recover');
    assert.deepEqual(readJsonBody(stub.calls[0].init), { recoveryCode: 'MH-OLD1' });
    const headers = new Headers(stub.calls[0].init.headers);
    assert.equal(headers.get('X-MMH-Client-Version'), '2');
    assert.equal(response.recoveryCode, 'MH-ROTATED');
  } finally {
    stub.restore();
  }
});

test('renewRecoveryCode envia userId no header e as duas provas no corpo', async () => {
  const stub = stubFetch({
    userId: 'user-1',
    recoveryCode: 'MH-ROTATED',
    recoveryCodeGeneratedAtUtc: '2026-12-14T12:00:00Z',
    recoveryCodeExpiresAtUtc: '2027-03-14T12:00:00Z',
  });

  try {
    const response = await renewRecoveryCode('user-1', 'MH-CURRENT');

    assert.equal(stub.calls[0].url, '/api/users/recovery-code/renew');
    const headers = new Headers(stub.calls[0].init.headers);
    assert.equal(headers.get('X-User-Id'), 'user-1');
    assert.deepEqual(readJsonBody(stub.calls[0].init), {
      userId: 'user-1',
      currentRecoveryCode: 'MH-CURRENT',
    });
    assert.equal(response.recoveryCode, 'MH-ROTATED');
  } finally {
    stub.restore();
  }
});

test('recoverUser propaga a mensagem genérica de código inválido/expirado/utilizado', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => new Response(
    JSON.stringify({ error: 'Código inválido ou expirado.' }),
    { status: 400, headers: { 'Content-Type': 'application/json' } },
  )) as typeof fetch;

  try {
    await assert.rejects(
      () => recoverUser('MH-INVALID'),
      (error: unknown) => {
        assert.deepEqual(error, {
          message: 'Código inválido ou expirado.',
          code: '400',
        });
        return true;
      },
    );
  } finally {
    globalThis.fetch = original;
  }
});
test('recoverUser transforma 426 em erro de atualização sem repetir a operação', async () => {
  const original = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response(
      JSON.stringify({
        error: 'Atualize o aplicativo para concluir a recuperação.',
        code: 'client_upgrade_required',
      }),
      { status: 426, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  try {
    await assert.rejects(
      () => recoverUser('MH-OLD1'),
      (error: unknown) => {
        assert.equal(isClientUpgradeRequired(error), true);
        assert.equal(
          (error as { message: string }).message,
          'Atualize o aplicativo para concluir a recuperação.',
        );
        return true;
      },
    );
    assert.deepEqual(calls, ['/api/users/recover']);
  } finally {
    globalThis.fetch = original;
  }
});

test('renewRecoveryCode transforma 426 em erro de atualização', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => new Response(
    JSON.stringify({
      error: 'Atualize o aplicativo para renovar o código.',
      code: 'client_upgrade_required',
    }),
    { status: 426, headers: { 'Content-Type': 'application/json' } },
  )) as typeof fetch;

  try {
    await assert.rejects(
      () => renewRecoveryCode('user-1', 'MH-CURRENT'),
      (error: unknown) => isClientUpgradeRequired(error),
    );
  } finally {
    globalThis.fetch = original;
  }
});
test('prepareRecovery chama /recover/prepare e mantém o código apenas na resposta', async () => {
  const stub = stubFetch({
    userId: 'user-1',
    operationId: '11111111-1111-1111-1111-111111111111',
    activationCapability: 'capability-1',
    recoveryCode: 'MH-NEWCODE',
    recoveryCodeGeneratedAtUtc: '2026-12-14T12:00:00Z',
    recoveryCodeExpiresAtUtc: '2027-03-14T12:00:00Z',
    operationExpiresAtUtc: '2026-12-14T12:10:00Z',
  });

  try {
    const response = await prepareRecovery('MH-OLD1');

    assert.equal(stub.calls[0].url, '/api/users/recover/prepare');
    assert.deepEqual(readJsonBody(stub.calls[0].init), { recoveryCode: 'MH-OLD1' });
    assert.equal(response.recoveryCode, 'MH-NEWCODE');
    assert.equal(response.operationId, '11111111-1111-1111-1111-111111111111');
    assert.equal(response.activationCapability, 'capability-1');
  } finally {
    stub.restore();
  }
});

test('prepareRenewal envia userId no header e as duas provas no corpo', async () => {
  const stub = stubFetch({
    userId: 'user-1',
    operationId: '22222222-2222-2222-2222-222222222222',
    activationCapability: 'capability-2',
    recoveryCode: 'MH-NEWCODE',
    recoveryCodeGeneratedAtUtc: '2026-12-14T12:00:00Z',
    recoveryCodeExpiresAtUtc: '2027-03-14T12:00:00Z',
    operationExpiresAtUtc: '2026-12-14T12:10:00Z',
  });

  try {
    const response = await prepareRenewal('user-1', 'MH-CURRENT');

    assert.equal(stub.calls[0].url, '/api/users/recovery-code/renew/prepare');
    const headers = new Headers(stub.calls[0].init.headers);
    assert.equal(headers.get('X-User-Id'), 'user-1');
    assert.deepEqual(readJsonBody(stub.calls[0].init), {
      userId: 'user-1',
      currentRecoveryCode: 'MH-CURRENT',
    });
    assert.equal(response.recoveryCode, 'MH-NEWCODE');
  } finally {
    stub.restore();
  }
});

test('activateRecoveryCode envia a capability e não recebe novo código', async () => {
  const stub = stubFetch({
    userId: 'user-1',
    operationId: '33333333-3333-3333-3333-333333333333',
    recoveryCodeGeneratedAtUtc: '2026-12-14T12:00:00Z',
    recoveryCodeExpiresAtUtc: '2027-03-14T12:00:00Z',
    activatedAtUtc: '2026-12-14T12:01:00Z',
    alreadyActivated: false,
  });

  try {
    const response = await activateRecoveryCode(
      'user-1',
      '33333333-3333-3333-3333-333333333333',
      'capability-3',
    );

    assert.equal(stub.calls[0].url, '/api/users/recovery-code/activate');
    const headers = new Headers(stub.calls[0].init.headers);
    assert.equal(headers.get('X-User-Id'), 'user-1');
    assert.deepEqual(readJsonBody(stub.calls[0].init), {
      userId: 'user-1',
      operationId: '33333333-3333-3333-3333-333333333333',
      activationCapability: 'capability-3',
    });
    assert.equal(response.alreadyActivated, false);
    assert.equal('recoveryCode' in response, false);
  } finally {
    stub.restore();
  }
});

test('prepareRenewal transforma 426 em erro de atualização sem ativar nada', async () => {
  const original = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response(
      JSON.stringify({
        error: 'Atualize o aplicativo para renovar o código.',
        code: 'client_upgrade_required',
      }),
      { status: 426, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  try {
    await assert.rejects(
      () => prepareRenewal('user-1', 'MH-CURRENT'),
      (error: unknown) => isClientUpgradeRequired(error),
    );
    assert.deepEqual(calls, ['/api/users/recovery-code/renew/prepare']);
  } finally {
    globalThis.fetch = original;
  }
});
