import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { typesLabel } from './typesLabel';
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

/** Event type filter (spec §7.4): pick any number of types; none picked means every type. */
const VibePicker = ({ selected = [], onChange, types = [], count }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const headingId = useId();
  const picked = new Set(selected.map(String));
  const chosen = types.filter((type) => picked.has(String(type._id)));
  const visibleTypes = types.filter((type) =>
    type.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()),
  );
  const close = () => dialogRef.current?.close();
  const toggle = (id) => {
    const key = String(id);
    onChange(picked.has(key) ? selected.filter((s) => String(s) !== key) : [...selected, key]);
  };

  return (
    <div className="map-type-filter">
      <button
        ref={triggerRef}
        type="button"
        className="map-type-trigger surf"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={'Filter event types. Showing ' + typesLabel(chosen) + '.'}
        onClick={() => {
          setSearch('');
          setOpen(true);
          dialogRef.current?.showModal();
        }}
      >
        <FilterIcon />
        <span>
          Event type <strong>{typesLabel(chosen)}</strong>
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
            aria-pressed={!chosen.length}
            onClick={() => onChange([])}
          >
            <span className="map-type-art" aria-hidden="true">
              ✦
            </span>
            <span>
              <strong>Everything</strong>
              <small>A little bit of every kind of plan</small>
            </span>
            <span className="map-type-check" aria-hidden="true">
              {!chosen.length ? '✓' : ''}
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
                aria-pressed={picked.has(String(type._id))}
                onClick={() => toggle(type._id)}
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
                  {picked.has(String(type._id)) ? '✓' : ''}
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
          <footer className="map-type-foot">
            <span>
              {chosen.length
                ? `${chosen.length} ${chosen.length === 1 ? 'type' : 'types'} picked`
                : 'Pick as many types as you like.'}
            </span>
            <button type="button" className="map-type-done" onClick={close}>
              {typeof count === 'number'
                ? `Show ${count} ${count === 1 ? 'plan' : 'plans'}`
                : 'Done'}
            </button>
          </footer>
        </dialog>,
        document.body,
      )}
    </div>
  );
};

export default VibePicker;
