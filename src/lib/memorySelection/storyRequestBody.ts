/**
 * Corpo do `POST /api/stories`.
 *
 * Sem seleção o corpo é `undefined` de propósito: o endpoint aceita (e sempre
 * aceitou) requisição sem corpo para gerar com todas as memórias. Mandar
 * `{ memoryIds: [] }` seria lido pelo backend como "seleção vazia" e recusado —
 * exatamente o oposto do comportamento padrão.
 */
export function buildStoryRequestBody(memoryIds?: readonly string[]): string | undefined {
  if (!memoryIds || memoryIds.length === 0) {
    return undefined;
  }

  return JSON.stringify({ memoryIds });
}
