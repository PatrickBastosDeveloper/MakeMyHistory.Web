import { useCallback, useEffect, useMemo } from 'react';
import { Button } from '../../components/Button';
import { LoadingState } from '../../components/LoadingState';
import { MemorySelectionGroup } from './MemorySelectionGroup';
import { YearRangePicker } from './YearRangePicker';
import { useMemorySelection } from './useMemorySelection';
import { useMemorySelectionList } from '../../hooks/useMemorySelectionList';
import {
  MAX_SELECTABLE,
  MIN_SELECTABLE,
  describeGenerateAction,
  describeSelection,
  groupMemoriesByYear,
  listAvailableYears,
} from '../../lib/memorySelection';

type MemorySelectionModalProps = {
  isOpen: boolean;
  userId: string;
  isGenerating: boolean;
  onClose: () => void;
  onGenerate: (memoryIds: string[]) => void;
};

/**
 * Seletor de memórias para a geração da história.
 *
 * A seleção existe apenas enquanto este componente está montado: ao fechar, o
 * estado morre. É assim que o app volta à visão original depois da geração, sem
 * filtros, sem seleção e sem alterar a ordem da timeline.
 */
export function MemorySelectionModal({
  isOpen,
  userId,
  isGenerating,
  onClose,
  onGenerate,
}: MemorySelectionModalProps) {
  const selectionListQuery = useMemorySelectionList(userId, isOpen);
  const memories = useMemo(
    () => selectionListQuery.data ?? [],
    [selectionListQuery.data],
  );

  const preselectAll = memories.length > 0 && memories.length <= MAX_SELECTABLE;
  const selection = useMemorySelection(memories, preselectAll);

  const groups = useMemo(() => groupMemoriesByYear(memories), [memories]);
  const years = useMemo(() => listAvailableYears(memories), [memories]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!isOpen) return;

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const isLoading = selectionListQuery.isLoading;
  const isError = selectionListQuery.isError;
  const hasMemories = memories.length > 0;

  return (
    <div className="modal-overlay selection-overlay" onClick={onClose}>
      <div
        className="selection-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Escolher memórias da história"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="selection-modal__header">
          <div className="selection-modal__heading">
            <h2 className="selection-modal__title">Escolher memórias</h2>
            <p className="selection-modal__subtitle">
              A história será escrita só com as memórias que você marcar.
            </p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </header>

        <div className="selection-toolbar">
          <span className="selection-toolbar__count">
            {describeSelection(selection.selectedCount, memories.length)}
          </span>
          <div className="selection-toolbar__actions">
            <Button
              type="button"
              variant="ghost"
              className="selection-toolbar__action"
              disabled={!hasMemories}
              onClick={selection.selectAll}
            >
              Todas
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="selection-toolbar__action"
              disabled={selection.selectedCount === 0}
              onClick={selection.clearAll}
            >
              Nenhuma
            </Button>
          </div>
        </div>

        {hasMemories ? (
          <YearRangePicker years={years} onApply={selection.selectYearRange} />
        ) : null}

        {selection.limitMessage ? (
          <p className="selection-limit">{selection.limitMessage}</p>
        ) : null}

        <div className="selection-modal__body">
          {isLoading ? (
            <LoadingState label="Carregando suas memórias..." />
          ) : isError ? (
            <div className="selection-empty">
              <p className="selection-empty__title">Não foi possível carregar suas memórias.</p>
              <Button type="button" variant="ghost" onClick={() => void selectionListQuery.refetch()}>
                Tentar novamente
              </Button>
            </div>
          ) : !hasMemories ? (
            <div className="selection-empty">
              <p className="selection-empty__title">Nenhuma memória para escolher.</p>
              <p className="selection-empty__desc">
                Registre pelo menos {MIN_SELECTABLE} memórias para criar uma história.
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <MemorySelectionGroup
                key={group.year ?? 'sem-data'}
                group={group}
                selectedIds={selection.selectedIds}
                onToggle={selection.toggle}
                onSelectIds={selection.selectIds}
                onClearIds={selection.clearIds}
              />
            ))
          )}
        </div>

        <footer className="selection-modal__footer">
          <p className="selection-hint">
            {selection.canGenerate
              ? `Baseada em ${selection.selectedCount} ${selection.selectedCount === 1 ? 'memória' : 'memórias'}`
              : `Selecione ao menos ${MIN_SELECTABLE} memórias`}
          </p>
          <div className="selection-modal__footer-actions">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isGenerating}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={!selection.canGenerate || isGenerating}
              onClick={() => onGenerate(selection.selectedIds)}
            >
              {isGenerating
                ? 'Escrevendo...'
                : selection.canGenerate
                  ? describeGenerateAction(selection.selectedCount)
                  : 'Gerar história'}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}
