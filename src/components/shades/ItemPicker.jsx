import { useEffect, useId, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { shadesApi } from '../../api/shades';
import useDebounce from '../../hooks/useDebounce';
import './shades.css';

/**
 * Catalogue autocomplete for one list (spec §5.2): 250 ms debounce, ARIA combobox with arrow
 * keys / Enter / Escape, provider thumbnails where allowed, and "Can't find it? Add as text".
 * onPick(item) receives a catalogue item or { provider: 'text', title, kind, verified: false }.
 */
const ItemPicker = ({ list, onPick, disabled }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listboxId = useId();
  const inputRef = useRef(null);
  const debounced = useDebounce(query.trim(), 250);

  const results = useQuery({
    queryKey: ['catalog-search', list.kind, debounced.toLowerCase()],
    queryFn: () => shadesApi.search({ kind: list.kind, q: debounced }),
    enabled: debounced.length >= 2,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const hits = results.data || [];
  const options = debounced.length >= 2 ? [...hits, { addAsText: true }] : [];

  useEffect(() => setActive(0), [debounced]);

  const choose = (option) => {
    if (!option) return;
    if (option.addAsText) {
      onPick({ kind: list.kind, provider: 'text', title: query.trim(), verified: false });
    } else {
      onPick(option);
    }
    setQuery('');
    setOpen(false);
    inputRef.current?.focus();
  };

  const busy = results.error?.response?.data?.code === 'CATALOG_BUSY';
  const unavailable = results.isError && !busy;

  return (
    <div className="shade-picker">
      <input
        ref={inputRef}
        className="input-soft w-full"
        role="combobox"
        aria-expanded={open && options.length > 0}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={open && options.length ? `${listboxId}-${active}` : undefined}
        aria-label={`Add ${list.singular}`}
        placeholder={disabled ? `${list.label}: list is full (5)` : list.placeholder}
        value={query}
        disabled={disabled}
        maxLength={100}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!options.length) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setActive((i) => (i + 1) % options.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => (i - 1 + options.length) % options.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            choose(options[active]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
      />
      {list.hint && <p className="text-xs text-slate-500 mt-1">{list.hint}</p>}
      {open && debounced.length >= 2 && (
        <ul
          className="shade-options"
          id={listboxId}
          role="listbox"
          aria-label={`${list.label} results`}
        >
          {results.isFetching && !hits.length && (
            <li className="shade-picker-status">Searching…</li>
          )}
          {busy && (
            <li className="shade-picker-status">
              Search is busy right now. Add it as text, or try again in a moment.
            </li>
          )}
          {unavailable && (
            <li className="shade-picker-status">
              Search isn’t available right now. You can add it as text.
            </li>
          )}
          {results.isSuccess && !hits.length && (
            <li className="shade-picker-status">No matches.</li>
          )}
          {options.map((option, i) => (
            <li
              key={option.addAsText ? 'text' : `${option.provider}:${option.providerId}`}
              id={`${listboxId}-${i}`}
              role="option"
              aria-selected={i === active}
              className="shade-option"
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(option);
              }}
            >
              {option.addAsText ? (
                <>
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="shade-option-text">
                    Can’t find it? Add “{query.trim()}” as text
                  </span>
                </>
              ) : (
                <>
                  {option.thumbUrl ? (
                    <img className="shade-thumb" src={option.thumbUrl} alt="" loading="lazy" />
                  ) : null}
                  <span className="shade-item-text">
                    <span className="shade-item-title block">{option.title}</span>
                    {option.subtitle && (
                      <span className="shade-item-sub block">{option.subtitle}</span>
                    )}
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ItemPicker;
