import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_SELECTABLE,
  MIN_SELECTABLE,
  addToSelection,
  getSelectionLimitMessage,
  idsOfYearRange,
  removeFromSelection,
  toggleSelection,
} from '../../lib/memorySelection';
import type { SelectableMemory } from '../../lib/memorySelection';

/**
 * Estado da seleção temporária de memórias.
 *
 * Vive enquanto o seletor está aberto. Nada aqui é persistido: fechar ou gerar a
 * história descarta a seleção, que é exatamente o requisito de "voltar à visão
 * original" depois da geração.
 */
export function useMemorySelection(
  memories: readonly SelectableMemory[],
  preselectAll: boolean,
) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const initializedRef = useRef(false);

  // Pré-seleção só quando a lista inteira cabe no teto — marcar 20 de 63 seria
  // uma escolha arbitrária disfarçada de padrão.
  useEffect(() => {
    if (initializedRef.current || memories.length === 0) return;

    initializedRef.current = true;
    if (preselectAll) {
      setSelectedIds(memories.map((memory) => memory.id));
    }
  }, [memories, preselectAll]);

  const toggle = useCallback((id: string) => {
    setSelectedIds((current) => toggleSelection(current, id).ids);
  }, []);

  const selectIds = useCallback((ids: string[]) => {
    setSelectedIds((current) => addToSelection(current, ids).ids);
  }, []);

  const clearIds = useCallback((ids: string[]) => {
    setSelectedIds((current) => removeFromSelection(current, ids));
  }, []);

  const selectYearRange = useCallback(
    (fromYear: number, toYear: number) => {
      setSelectedIds((current) =>
        addToSelection(current, idsOfYearRange(memories, fromYear, toYear)).ids,
      );
    },
    [memories],
  );

  const selectAll = useCallback(() => {
    setSelectedIds(memories.slice(0, MAX_SELECTABLE).map((memory) => memory.id));
  }, [memories]);

  const clearAll = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const selectedCount = selectedIds.length;
  const isAtLimit = selectedCount >= MAX_SELECTABLE;

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const isSelected = useCallback((id: string) => selectedIdSet.has(id), [selectedIdSet]);

  return {
    selectedIds,
    selectedCount,
    isAtLimit,
    limitMessage: getSelectionLimitMessage(isAtLimit),
    canGenerate: selectedCount >= MIN_SELECTABLE,
    isSelected,
    toggle,
    selectIds,
    clearIds,
    selectYearRange,
    selectAll,
    clearAll,
  };
}
