import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSaveProfilePayload } from '../../src/lib/profile/index.ts';

/**
 * IDOR do perfil: o dono do perfil é identificado apenas pelo header.
 *
 * Enquanto o `userId` também viajava no corpo, o backend confiava nessa cópia e
 * qualquer cliente podia gravar no perfil de outra conta. Estes testes travam o
 * contrato do lado do cliente: uma única fonte de identidade.
 */

test('o corpo do perfil leva apenas nome e data de nascimento', () => {
  const payload = buildSaveProfilePayload({ name: 'Ana', birthDate: '1990-05-20' });

  assert.deepEqual(payload, { name: 'Ana', birthDate: '1990-05-20' });
  assert.deepEqual(Object.keys(payload).sort(), ['birthDate', 'name']);
});

test('o corpo do perfil nunca inclui userId, mesmo se o chamador passar um', () => {
  const inputWithIdentity = {
    name: 'Ana',
    birthDate: '1990-05-20',
    userId: 'user-de-outra-pessoa',
  };

  const payload = buildSaveProfilePayload(inputWithIdentity);

  assert.equal('userId' in payload, false);
  assert.deepEqual(payload, { name: 'Ana', birthDate: '1990-05-20' });
});

test('o corpo do perfil não carrega campos extras arbitrários', () => {
  const payload = buildSaveProfilePayload({
    name: 'Ana',
    birthDate: '1990-05-20',
    // campos que poderiam ser copiados por um spread descuidado
    recoveryCode: 'MH-ABCDE',
    isAdmin: true,
  } as { name: string; birthDate: string });

  assert.deepEqual(Object.keys(payload).sort(), ['birthDate', 'name']);
});
