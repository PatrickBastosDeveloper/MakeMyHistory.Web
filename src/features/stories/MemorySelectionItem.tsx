import type { SelectableMemory } from '../../lib/memorySelection';

type MemorySelectionItemProps = {
  memory: SelectableMemory;
  isSelected: boolean;
  onToggle: (id: string) => void;
};

/** Rótulo de data do item; o ano já aparece no cabeçalho do grupo. */
function formatItemDate(memory: SelectableMemory): string | null {
  if (memory.eventDate) {
    const parts = memory.eventDate.split('-');
    if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  }

  if (memory.dateType === 'Age' && typeof memory.age === 'number') {
    return `${memory.age} anos`;
  }

  return null;
}

export function MemorySelectionItem({ memory, isSelected, onToggle }: MemorySelectionItemProps) {
  const dateLabel = formatItemDate(memory);

  return (
    <label className={`selection-item${isSelected ? ' selection-item--selected' : ''}`}>
      <input
        type="checkbox"
        className="selection-item__checkbox"
        checked={isSelected}
        onChange={() => onToggle(memory.id)}
      />
      <span className="selection-item__body">
        <span className="selection-item__title">{memory.title}</span>
        {memory.excerpt ? (
          <span className="selection-item__excerpt">{memory.excerpt}</span>
        ) : null}
        {dateLabel ? <span className="selection-item__date">{dateLabel}</span> : null}
      </span>
    </label>
  );
}
