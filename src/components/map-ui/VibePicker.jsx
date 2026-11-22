import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './EventTypeFilter.css';

const FilterIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M4 7h16M7 12h10M10 17h4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const VibePicker = ({ active, onChange, types = [] }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const headingId = useId();
  const selected = types.find((type) => String(type._id) === String(active));
  const visibleTypes = types.filter((type) =>
    type.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  const close = () => dialogRef.current?.close();
  const choose = (id) => {
    onChange(id);
    close();
  };

  return (
    <div className="map-type-filter">
      <button
        ref={triggerRef}
        type="button"
        className="map-type-trigger surf"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={'Filter event types. Showing ' + (selected?.name || 'All types') + '.'}
        onClick={() => {
          setSearch('');
          setOpen(true);
          dialogRef.current?.showModal();
        }}
      >
        <FilterIcon />
        <span>
          Event type{' '}
          <strong>{selected ? selected.emoji + ' ' + selected.name : 'All types'}</strong>
        </span>
        <span aria-hidden="true">⌄</span>
      </button>
      {createPortal(
        <dialog
          ref={dialogRef}
          className="map-type-sheet surf"
          aria-labelledby={headingId}
          onKeyDownCapture={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              close();
            }
          }}
          onClose={() => {
            setOpen(false);
            triggerRef.current?.focus();
          }}
          onClick={(event) => {
            if (event.target === dialogRef.current) {
              const rect = dialogRef.current.getBoundingClientRect();
              if (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
              )
                close();
            }
          }}
        >
          <header className="map-type-sheet-head">
            <div>
              <p>Find your plan</p>
              <h2 id={headingId}>What sounds good?</h2>
            </div>
            <button
              type="button"
              className="map-type-close"
              onClick={close}
              aria-label="Close event type filter"
            >
              ×
            </button>
          </header>
          <div className="map-type-search">
            <FilterIcon />
            <input
              autoFocus
              type="search"
              aria-label="Search event types"
              placeholder="Search music, food, walks…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <button
            type="button"
            className="map-type-option map-type-all"
            aria-pressed={!selected}
            onClick={() => choose(null)}
          >
            <span className="map-type-art" aria-hidden="true">
              ✦
            </span>
            <span>
              <strong>Everything</strong>
              <small>A little bit of every kind of plan</small>
            </span>
            <span className="map-type-check" aria-hidden="true">
              {!selected ? '✓' : ''}
            </span>
          </button>
          <div className="map-type-results">
            <span>Explore by type</span>
            <span aria-live="polite">
              {visibleTypes.length} {visibleTypes.length === 1 ? 'type' : 'types'}
            </span>
          </div>
          <div className="map-type-options" role="group" aria-label="Event types">
            {visibleTypes.map((type) => (
              <button
                key={type._id}
                type="button"
                className="map-type-option"
                aria-pressed={String(active) === String(type._id)}
                onClick={() => choose(type._id)}
              >
                <span
                  className="map-type-art"
                  style={{ '--type-color': type.color || 'var(--pop)' }}
                  aria-hidden="true"
                >
                  {type.emoji || '✦'}
                </span>
                <strong>{type.name}</strong>
                <span className="map-type-check" aria-hidden="true">
                  {String(active) === String(type._id) ? '✓' : ''}
                </span>
              </button>
            ))}
            {!visibleTypes.length && (
              <p className="map-type-empty">
                {search
                  ? 'No matching types. Try another word or choose Everything.'
                  : 'New event types will appear here when they’re added.'}
              </p>
            )}
          </div>
          <footer className="map-type-foot">Pick a type to see its plans on the map.</footer>
        </dialog>,
        document.body,
      )}
    </div>
  );
};

export default VibePicker;
