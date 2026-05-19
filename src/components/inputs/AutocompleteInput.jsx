import { forwardRef, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';

// TODO: resolve `source` (e.g. 'spotify-artists') against real APIs in a later prompt.
// For now, returns a fixed list so the UI is exercisable.
const STATIC_SOURCE_RESULTS = ['Option A', 'Option B'];

const AutocompleteInput = forwardRef(
  (
    {
      value = [],
      onChange,
      label,
      error,
      placeholder = 'Search and pick',
      source,
      className,
      id,
      name,
    },
    ref,
  ) => {
    const [draft, setDraft] = useState('');
    const inputId = id || name;
    const errorMessage = typeof error === 'string' ? error : error?.message;

    const suggestions = useMemo(() => {
      const term = draft.trim().toLowerCase();
      if (!term) return [];
      return STATIC_SOURCE_RESULTS.filter(
        (o) => o.toLowerCase().includes(term) && !value.includes(o),
      );
    }, [draft, value]);

    const commit = (item) => {
      if (!item) return;
      if (value.includes(item)) return;
      onChange?.([...value, item]);
      setDraft('');
    };

    const remove = (item) => onChange?.(value.filter((t) => t !== item));

    return (
      <div className={clsx('flex flex-col gap-1', className)}>
        {label && (
          <label htmlFor={inputId} className="text-xs uppercase tracking-wider text-slate-400">
            {label}
          </label>
        )}
        <div className="relative">
          <div
            className={clsx(
              'input-soft flex flex-wrap items-center gap-1.5 py-2 cursor-text',
              errorMessage && 'ring-2 ring-error/40',
            )}
            onClick={() => document.getElementById(inputId)?.focus()}
          >
            {value.map((tag) => (
              <span key={tag} className="pill bg-periwinkle-100 text-periwinkle-700">
                {tag}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(tag);
                  }}
                  className="ml-1 text-periwinkle-700/70 hover:text-periwinkle-700"
                  aria-label={`Remove ${tag}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <input
              ref={ref}
              id={inputId}
              name={name}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={value.length === 0 ? placeholder : ''}
              className="flex-1 min-w-[8ch] bg-transparent outline-none text-sm text-slate-800 placeholder-slate-400 py-1"
              data-source={source}
            />
          </div>
          {suggestions.length > 0 && (
            <div className="absolute z-10 left-0 right-0 mt-1 card-soft-sm flex flex-col">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => commit(s)}
                  className="text-left px-3 py-2 rounded-soft-xs hover:bg-periwinkle-50 text-sm text-slate-800"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
        {errorMessage && <span className="text-xs text-error">{errorMessage}</span>}
      </div>
    );
  },
);

AutocompleteInput.displayName = 'AutocompleteInput';
export default AutocompleteInput;
