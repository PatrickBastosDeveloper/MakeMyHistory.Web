import type { DateType } from '../../types/memory';

/**
 * Teto de memórias por história. Espelha `PromptBuilder.MaxMemoriesInPrompt` no
 * backend: acima disso a IA não receberia as memórias extras, e prometer ao
 * usuário algo que não vai ser usado é pior do que bloquear com uma mensagem.
 */
export const MAX_SELECTABLE = 20;

/** Mínimo de memórias para uma história. Espelha `GenerateStory.MinMemoriesForStory`. */
export const MIN_SELECTABLE = 3;

export type SelectableMemory = {
  id: string;
  title: string;
  excerpt?: string;
  eventDate?: string;
  eventYear?: number;
  dateType?: DateType;
  age?: number;
};

export type MemoryYearGroup = {
  /** Ano do grupo; `null` para o grupo "Sem data". */
  year: number | null;
  label: string;
  memories: SelectableMemory[];
};

export type SelectionResult = {
  ids: string[];
  /** `true` quando o teto impediu que algum item fosse adicionado. */
  limited: boolean;
};

export const UNDATED_GROUP_LABEL = 'Sem data';

/**
 * Ano usado para agrupar e para o intervalo.
 *
 * Memórias do tipo "Idade na época" ficam de fora (`null`): o `eventYear` delas é
 * uma estimativa calculada na gravação (`anoAtual - idade`), então o grupo
 * "mudaria de ano" a cada virada — um agrupamento que se move não é agrupamento.
 * Elas continuam selecionáveis individualmente, no grupo "Sem data".
 */
export function getSelectionYear(memory: SelectableMemory): number | null {
  if (memory.dateType === 'Age') return null;

  if (typeof memory.eventYear === 'number' && Number.isInteger(memory.eventYear)) {
    return memory.eventYear;
  }

  if (memory.eventDate) {
    const year = Number(memory.eventDate.slice(0, 4));
    return Number.isInteger(year) && year > 0 ? year : null;
  }

  return null;
}

/** Grupos por ano em ordem decrescente, com o grupo "Sem data" por último. */
export function groupMemoriesByYear(memories: readonly SelectableMemory[]): MemoryYearGroup[] {
  const byYear = new Map<number, SelectableMemory[]>();
  const undated: SelectableMemory[] = [];

  for (const memory of memories) {
    const year = getSelectionYear(memory);

    if (year === null) {
      undated.push(memory);
      continue;
    }

    const group = byYear.get(year);
    if (group) {
      group.push(memory);
    } else {
      byYear.set(year, [memory]);
    }
  }

  const groups: MemoryYearGroup[] = [...byYear.entries()]
    .sort(([left], [right]) => right - left)
    .map(([year, groupMemories]) => ({
      year,
      label: String(year),
      memories: groupMemories,
    }));

  if (undated.length > 0) {
    groups.push({ year: null, label: UNDATED_GROUP_LABEL, memories: undated });
  }

  return groups;
}

/** Anos presentes, do mais recente para o mais antigo. */
export function listAvailableYears(memories: readonly SelectableMemory[]): number[] {
  const years = new Set<number>();

  for (const memory of memories) {
    const year = getSelectionYear(memory);
    if (year !== null) years.add(year);
  }

  return [...years].sort((left, right) => right - left);
}

/** Ids do grupo de um ano (ou dos itens sem data, quando `year` é `null`). */
export function idsOfYear(memories: readonly SelectableMemory[], year: number | null): string[] {
  return memories
    .filter((memory) => getSelectionYear(memory) === year)
    .map((memory) => memory.id);
}

/** Ids dentro de um intervalo de anos, inclusivo nas duas pontas. */
export function idsOfYearRange(
  memories: readonly SelectableMemory[],
  fromYear: number,
  toYear: number,
): string[] {
  const min = Math.min(fromYear, toYear);
  const max = Math.max(fromYear, toYear);

  return memories
    .filter((memory) => {
      const year = getSelectionYear(memory);
      return year !== null && year >= min && year <= max;
    })
    .map((memory) => memory.id);
}

/**
 * União respeitando `MAX_SELECTABLE`. Nunca remove o que já estava selecionado:
 * quem chama escolheu aquilo antes e não pediu para desfazer.
 */
export function addToSelection(
  selected: readonly string[],
  ids: readonly string[],
): SelectionResult {
  const merged = new Set(selected);
  let limited = false;

  for (const id of ids) {
    if (merged.has(id)) continue;

    if (merged.size >= MAX_SELECTABLE) {
      limited = true;
      break;
    }

    merged.add(id);
  }

  return { ids: [...merged], limited };
}

export function removeFromSelection(
  selected: readonly string[],
  ids: readonly string[],
): string[] {
  const toRemove = new Set(ids);
  return selected.filter((id) => !toRemove.has(id));
}

export function toggleSelection(
  selected: readonly string[],
  id: string,
): SelectionResult {
  if (selected.includes(id)) {
    return { ids: removeFromSelection(selected, [id]), limited: false };
  }

  return addToSelection(selected, [id]);
}

export function isAllSelected(
  selected: readonly string[],
  ids: readonly string[],
): boolean {
  if (ids.length === 0) return false;

  const selectedSet = new Set(selected);
  return ids.every((id) => selectedSet.has(id));
}

export function isAnySelected(
  selected: readonly string[],
  ids: readonly string[],
): boolean {
  const selectedSet = new Set(selected);
  return ids.some((id) => selectedSet.has(id));
}

/** Ex.: "7 de 63 memórias". */
export function describeSelection(count: number, total: number): string {
  const noun = total === 1 ? 'memória' : 'memórias';
  return `${count} de ${total} ${noun}`;
}

/** Ex.: "Gerar história com 7 memórias". */
export function describeGenerateAction(count: number): string {
  return `Gerar história com ${count} ${count === 1 ? 'memória' : 'memórias'}`;
}

/** Mensagem quando o teto é atingido; `null` enquanto houver espaço. */
export function getSelectionLimitMessage(limited: boolean): string | null {
  return limited ? `Uma história usa até ${MAX_SELECTABLE} memórias por vez.` : null;
}
