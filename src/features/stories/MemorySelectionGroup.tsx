import { Button } from '../../components/Button';
import { MemorySelectionItem } from './MemorySelectionItem';
import { isAllSelected } from '../../lib/memorySelection';
import type { MemoryYearGroup } from '../../lib/memorySelection';

type MemorySelectionGroupProps = {
  group: MemoryYearGroup;
  selectedIds: readonly string[];
  onToggle: (id: string) => void;
  onSelectIds: (ids: string[]) => void;
  onClearIds: (ids: string[]) => void;
};

export function MemorySelectionGroup({
  group,
  selectedIds,
  onToggle,
  onSelectIds,
  onClearIds,
}: MemorySelectionGroupProps) {
  const ids = group.memories.map((memory) => memory.id);
  const selectedSet = new Set(selectedIds);
  const selectedInGroup = ids.filter((id) => selectedSet.has(id)).length;
  const allSelected = isAllSelected(selectedIds, ids);

  return (
    <section className="selection-group" aria-label={`Memórias de ${group.label}`}>
      <header className="selection-group__header">
        <div className="selection-group__heading">
          <h3 className="selection-group__title">{group.label}</h3>
          <span className="selection-group__count">
            {selectedInGroup} de {group.memories.length}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="selection-group__action"
          onClick={() => (allSelected ? onClearIds(ids) : onSelectIds(ids))}
        >
          {allSelected ? 'Limpar' : 'Selecionar todas'}
        </Button>
      </header>

      <div className="selection-group__items">
        {group.memories.map((memory) => (
          <MemorySelectionItem
            key={memory.id}
            memory={memory}
            isSelected={selectedSet.has(memory.id)}
            onToggle={onToggle}
          />
        ))}
      </div>
    </section>
  );
}
