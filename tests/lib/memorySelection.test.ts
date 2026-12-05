import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SELECTABLE,
  addToSelection,
  describeGenerateAction,
  describeSelection,
  getSelectionLimitMessage,
  getSelectionYear,
  groupMemoriesByYear,
  idsOfYear,
  idsOfYearRange,
  isAllSelected,
  isAnySelected,
  listAvailableYears,
  removeFromSelection,
  toggleSelection,
} from '../../src/lib/memorySelection/index.ts';
import type { SelectableMemory } from '../../src/lib/memorySelection/index.ts';

/**
 * Lógica pura do seletor de memórias: agrupamento por ano, operações de conjunto
 * e o teto de 20. É aqui que "desmarquei essa memória" ganha significado — o que
 * está selecionado nesta camada é exatamente o que vai no request.
 */

function memory(partial: Partial<SelectableMemory> & { id: string }): SelectableMemory {
  return { title: `Memória ${partial.id}`, ...partial };
}

function fullDate(id: string, eventDate: string): SelectableMemory {
  return memory({ id, dateType: 'FullDate', eventDate, eventYear: Number(eventDate.slice(0, 4)) });
}

function yearOnly(id: string, eventYear: number): SelectableMemory {
  return memory({ id, dateType: 'YearOnly', eventYear });
}

function ageMemory(id: string, age: number, eventYear: number): SelectableMemory {
  return memory({ id, dateType: 'Age', age, eventYear });
}

// ── Ano de agrupamento ───────────────────────────────────────

test('getSelectionYear prefere eventYear', () => {
  assert.equal(getSelectionYear(yearOnly('a', 2010)), 2010);
});

test('getSelectionYear deriva de eventDate quando falta eventYear', () => {
  assert.equal(getSelectionYear(memory({ id: 'a', dateType: 'FullDate', eventDate: '2005-08-14' })), 2005);
});

test('getSelectionYear ignora memória de idade (ano é estimativa móvel)', () => {
  assert.equal(getSelectionYear(ageMemory('a', 15, 2010)), null);
});

test('getSelectionYear ignora memória sem data', () => {
  assert.equal(getSelectionYear(memory({ id: 'a' })), null);
});

// ── Agrupamento ──────────────────────────────────────────────

test('groupMemoriesByYear ordena do ano mais recente para o mais antigo', () => {
  const groups = groupMemoriesByYear([
    yearOnly('a', 2005),
    yearOnly('b', 2010),
    yearOnly('c', 2018),
  ]);

  assert.deepEqual(groups.map((group) => group.year), [2018, 2010, 2005]);
});

test('groupMemoriesByYear deixa "Sem data" por último, com idade e sem-data juntas', () => {
  const groups = groupMemoriesByYear([
    memory({ id: 'sem-data' }),
    yearOnly('ano', 2010),
    ageMemory('idade', 15, 2010),
  ]);

  assert.equal(groups.length, 2);
  assert.equal(groups[0].year, 2010);
  assert.equal(groups[1].year, null);
  assert.equal(groups[1].label, 'Sem data');
  assert.deepEqual(groups[1].memories.map((item) => item.id).sort(), ['idade', 'sem-data']);
});

test('groupMemoriesByYear não cria grupo "Sem data" quando todas têm ano', () => {
  const groups = groupMemoriesByYear([yearOnly('a', 2010), fullDate('b', '2011-01-01')]);

  assert.equal(groups.length, 2);
  assert.ok(groups.every((group) => group.year !== null));
});

test('groupMemoriesByYear com lista vazia devolve lista vazia', () => {
  assert.deepEqual(groupMemoriesByYear([]), []);
});

test('listAvailableYears devolve anos únicos em ordem decrescente', () => {
  const years = listAvailableYears([
    yearOnly('a', 2010),
    yearOnly('b', 2010),
    yearOnly('c', 1999),
    ageMemory('d', 20, 2006),
    memory({ id: 'e' }),
  ]);

  assert.deepEqual(years, [2010, 1999]);
});

// ── Seleção por ano e por intervalo ──────────────────────────

test('idsOfYear devolve só as memórias daquele ano', () => {
  const memories = [yearOnly('a', 2010), yearOnly('b', 2011), yearOnly('c', 2010)];

  assert.deepEqual(idsOfYear(memories, 2010).sort(), ['a', 'c']);
});

test('idsOfYearRange é inclusivo nas duas pontas', () => {
  const memories = [
    yearOnly('antes', 2004),
    yearOnly('inicio', 2005),
    yearOnly('meio', 2008),
    yearOnly('fim', 2010),
    yearOnly('depois', 2011),
  ];

  assert.deepEqual(idsOfYearRange(memories, 2005, 2010).sort(), ['fim', 'inicio', 'meio']);
});

test('idsOfYearRange aceita intervalo invertido', () => {
  const memories = [yearOnly('a', 2005), yearOnly('b', 2010)];

  assert.deepEqual(idsOfYearRange(memories, 2010, 2005).sort(), ['a', 'b']);
});

test('idsOfYearRange ignora memórias sem ano', () => {
  const memories = [yearOnly('com-ano', 2008), memory({ id: 'sem-data' }), ageMemory('idade', 20, 2008)];

  assert.deepEqual(idsOfYearRange(memories, 2000, 2020), ['com-ano']);
});

// ── Operações de conjunto e teto ─────────────────────────────

test('addToSelection soma sem duplicar', () => {
  const result = addToSelection(['a', 'b'], ['b', 'c']);

  assert.deepEqual(result.ids.sort(), ['a', 'b', 'c']);
  assert.equal(result.limited, false);
});

test('addToSelection respeita o teto de 20 e avisa', () => {
  const selected = Array.from({ length: MAX_SELECTABLE }, (_, index) => `s${index}`);

  const result = addToSelection(selected, ['extra-1', 'extra-2']);

  assert.equal(result.ids.length, MAX_SELECTABLE);
  assert.equal(result.limited, true);
  assert.ok(!result.ids.includes('extra-1'));
});

test('addToSelection não perde seleções anteriores ao aplicar um ano inteiro', () => {
  const memories = [yearOnly('a', 2010), yearOnly('b', 2010)];

  const result = addToSelection(['anterior'], idsOfYear(memories, 2010));

  assert.deepEqual(result.ids.sort(), ['a', 'anterior', 'b']);
});

test('removeFromSelection remove só o que foi pedido', () => {
  assert.deepEqual(removeFromSelection(['a', 'b', 'c'], ['b']).sort(), ['a', 'c']);
});

test('toggleSelection adiciona quando ausente e remove quando presente', () => {
  assert.deepEqual(toggleSelection(['a'], 'b').ids.sort(), ['a', 'b']);
  assert.deepEqual(toggleSelection(['a', 'b'], 'a').ids, ['b']);
});

test('toggleSelection no teto não adiciona e sinaliza o limite', () => {
  const selected = Array.from({ length: MAX_SELECTABLE }, (_, index) => `s${index}`);

  const result = toggleSelection(selected, 'nova');

  assert.equal(result.ids.length, MAX_SELECTABLE);
  assert.equal(result.limited, true);
});

test('isAllSelected e isAnySelected descrevem o estado do grupo', () => {
  assert.equal(isAllSelected(['a', 'b'], ['a', 'b']), true);
  assert.equal(isAllSelected(['a'], ['a', 'b']), false);
  assert.equal(isAnySelected(['a'], ['a', 'b']), true);
  assert.equal(isAnySelected([], ['a', 'b']), false);
  assert.equal(isAllSelected(['a'], []), false);
});

// ── Textos ───────────────────────────────────────────────────

test('describeSelection concorda em número', () => {
  assert.equal(describeSelection(7, 63), '7 de 63 memórias');
  assert.equal(describeSelection(1, 1), '1 de 1 memória');
  assert.equal(describeSelection(0, 12), '0 de 12 memórias');
});

test('describeGenerateAction concorda em número', () => {
  assert.equal(describeGenerateAction(7), 'Gerar história com 7 memórias');
  assert.equal(describeGenerateAction(1), 'Gerar história com 1 memória');
});

test('getSelectionLimitMessage só aparece quando o teto foi atingido', () => {
  assert.equal(getSelectionLimitMessage(false), null);
  assert.equal(getSelectionLimitMessage(true), `Uma história usa até ${MAX_SELECTABLE} memórias por vez.`);
});
