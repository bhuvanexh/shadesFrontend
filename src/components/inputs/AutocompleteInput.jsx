import { forwardRef, useState } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { useDebounce } from '../../hooks/useDebounce';
import { useArtistSearch } from '../../api/shades';

// Sources this input supports. Add to this map when wiring a new autocomplete
// to a backend — keeps the component agnostic and prevents string-typo bugs.
const SOURCES = {
  'spotify-artists': true,
};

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
    const debouncedDraft = useDebounce(draft.trim(), 300);

    // Only the spotify-artists source is wired today. The hook short-circuits
    // for <2 chars so it's safe to call unconditionally.
    const spotifyEnabled = source === 'spotify-artists';
    const { data: spotifyResults = [], isFetching } = useArtistSearch(
      spotifyEnabled ? debouncedDraft : '',
    );

    // Hide suggestions that the user has already added. For Spotify we match
    // by name (since the field stores names, not IDs — keeps embeddings text
    // human-readable).
    const suggestions = spotifyEnabled ? spotifyResults.filter((r) => !value.includes(r.name)) : [];

    const commit = (item) => {
      const name = typeof item === 'string' ? item : item?.name;
      if (!name) return;
      if (value.includes(name)) return;
      onChange?.([...value, name]);
      setDraft('');
    };

    const remove = (item) => onChange?.(value.filter((t) => t !== item));

    const sourceConfigured = SOURCES[source];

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
              onBlur={() => {
                // Commit any pending draft on blur so users don't lose typed
                // text by forgetting to pick a suggestion. The suggestion
                // buttons preventDefault on mousedown to dodge this when the
                // user is mid-click.
                if (draft.trim()) commit(draft.trim());
              }}
              placeholder={value.length === 0 ? placeholder : ''}
              className="flex-1 min-w-[8ch] bg-transparent outline-none text-sm text-slate-800 placeholder-slate-400 py-1"
              data-source={source}
            />
          </div>
          {sourceConfigured && draft.trim().length >= 2 && (
            <div className="absolute z-10 left-0 right-0 mt-1 card-soft-sm flex flex-col">
              {isFetching && !suggestions.length && (
                <div className="px-3 py-2 text-xs text-slate-400">Searching…</div>
              )}
              {!isFetching && !suggestions.length && (
                <div className="px-3 py-2 text-xs text-slate-400">No matches</div>
              )}
              {suggestions.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  // preventDefault on mousedown so the input doesn't lose
                  // focus before the click resolves — otherwise the input's
                  // onBlur commits the partial draft and the suggestion
                  // click commits on top of it, producing two wrong tags.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commit(r)}
                  className="text-left px-3 py-2 rounded-soft-xs hover:bg-periwinkle-50 text-sm text-slate-800"
                >
                  <div className="font-medium">{r.name}</div>
                  {r.genres?.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {r.genres.slice(0, 3).map((g) => (
                        <span
                          key={g}
                          className="pill bg-cream-100 text-slate-600 text-[10px] py-0.5"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              ))}
              {/* Spotify Developer Terms §IV.2 requires visible attribution
                  whenever Spotify content is shown to end users. */}
              <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-slate-400 border-t border-cream-200">
                Powered by Spotify
              </div>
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
