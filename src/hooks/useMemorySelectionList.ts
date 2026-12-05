import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryKeys';
import { getMemoriesForSelection } from '../services/memoriesService';
import type { SelectableMemory } from '../lib/memorySelection';

/**
 * Lista usada pelo seletor de memórias.
 *
 * `enabled` existe para o app não pagar uma requisição em toda abertura da Home:
 * a lista só é buscada quando o seletor é aberto. A query tem chave própria, então
 * nunca interfere no cache da timeline — abrir o seletor não reordena nem refiltra
 * a lista principal.
 */
export function useMemorySelectionList(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.memories.selection(userId),
    queryFn: async (): Promise<SelectableMemory[]> => {
      const response = await getMemoriesForSelection(userId);

      return (response.memories ?? []).map((memory) => ({
        id: memory.id,
        title: memory.title,
        excerpt: memory.excerpt ?? undefined,
        eventDate: memory.eventDate ?? undefined,
        eventYear: memory.eventYear ?? undefined,
        dateType: memory.dateType ?? undefined,
        age: memory.age ?? undefined,
      }));
    },
    enabled: Boolean(userId) && enabled,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
  });
}
