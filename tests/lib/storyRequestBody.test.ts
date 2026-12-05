import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildStoryRequestBody } from '../../src/lib/memorySelection/storyRequestBody.ts';

/**
 * O corpo do POST é o que separa "todas as memórias" de "estas memórias".
 * A regra crítica: sem seleção, nenhum corpo — é assim que o backend entende
 * "todas", e é o que o app já instalado faz.
 */

test('sem seleção não há corpo', () => {
  assert.equal(buildStoryRequestBody(), undefined);
  assert.equal(buildStoryRequestBody([]), undefined);
});

test('com seleção o corpo leva os ids na ordem recebida', () => {
  const body = buildStoryRequestBody(['b', 'a', 'c']);

  assert.ok(body);
  assert.deepEqual(JSON.parse(body), { memoryIds: ['b', 'a', 'c'] });
});

test('um único id ainda gera corpo', () => {
  const body = buildStoryRequestBody(['a']);

  assert.ok(body);
  assert.deepEqual(JSON.parse(body), { memoryIds: ['a'] });
});
