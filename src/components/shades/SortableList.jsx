import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, X } from 'lucide-react';
import './shades.css';

const Row = ({ entry, index, count, onMove, onRemove }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: entry.key,
  });
  const { item } = entry;
  return (
    <li
      ref={setNodeRef}
      className="shade-row"
      data-dragging={isDragging}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <span className="shade-rank" aria-hidden="true">
        {index + 1}
      </span>
      <button
        type="button"
        className="shade-handle"
        aria-label={`Drag to reorder ${item.title}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="w-4 h-4" aria-hidden="true" />
      </button>
      <span className="shade-item">
        {item.thumbUrl ? (
          <img className="shade-thumb" src={item.thumbUrl} alt="" loading="lazy" />
        ) : null}
        <span className="shade-item-text">
          <span className="shade-item-title block">
            {item.title}
            {item.verified === false && <span className="shade-badge-text">text</span>}
          </span>
          {item.subtitle && <span className="shade-item-sub block">{item.subtitle}</span>}
        </span>
      </span>
      <span className="shade-row-actions">
        <button
          type="button"
          className="shade-icon-btn"
          aria-label={`Move ${item.title} up`}
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="shade-icon-btn"
          aria-label={`Move ${item.title} down`}
          disabled={index === count - 1}
          onClick={() => onMove(index, index + 1)}
        >
          <ArrowDown className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="shade-icon-btn"
          aria-label={`Remove ${item.title}`}
          onClick={() => onRemove(entry.key)}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </span>
    </li>
  );
};

/**
 * Ranked list with drag to reorder (mouse, touch and keyboard via dnd-kit) plus explicit
 * up/down buttons, since dragging isn't for everyone. Rank 1 is the favourite.
 */
const SortableList = ({ entries, onMove, onRemove, label }) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  if (!entries.length) return null;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        const from = entries.findIndex((e) => e.key === active.id);
        const to = entries.findIndex((e) => e.key === over.id);
        onMove(from, to);
      }}
    >
      <SortableContext items={entries.map((e) => e.key)} strategy={verticalListSortingStrategy}>
        <ol className="shade-list" aria-label={label}>
          {entries.map((entry, index) => (
            <Row
              key={entry.key}
              entry={entry}
              index={index}
              count={entries.length}
              onMove={onMove}
              onRemove={onRemove}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
};

export default SortableList;
