import { forwardRef, useState, useMemo } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';

const TagInput = forwardRef(
  (
    {
      value = [],
      onChange,
      label,
      error,
      placeholder = 'Type and press Enter',
      options,
      maxTags,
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
      if (!options || !draft.trim()) return [];
      const term = draft.trim().toLowerCase();
      return options
        .filter((o) => o.toLowerCase().includes(term) && !value.includes(o))
        .slice(0, 6);
    }, [options, draft, value]);

    const commit = (tag) => {
      const trimmed = String(tag || '').trim();
      if (!trimmed) return;
      if (value.includes(trimmed)) return;
      if (maxTags && value.length >= maxTags) return;
      onChange?.([...value, trimmed]);
      setDraft('');
    };

    const remove = (tag) => onChange?.(value.filter((t) => t !== tag));

    const onKeyDown = (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        commit(draft);
      } else if (e.key === 'Backspace' && !draft && value.length) {
        remove(value[value.length - 1]);
      }
    };

    return (
      <div className={clsx('flex flex-col gap-1', className)}>
        {label && (
          <label htmlFor={inputId} className="text-xs uppercase tracking-wider text-slate-400">
            {label}
          </label>
        )}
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
            onKeyDown={onKeyDown}
            onBlur={() => {
              // Commit any pending draft so users don't lose typed text by
              // forgetting to press Enter — they'll hit this code path the
              // moment focus moves to (e.g.) the submit button.
              if (draft.trim()) commit(draft);
            }}
            placeholder={value.length === 0 ? placeholder : ''}
            className="flex-1 min-w-[8ch] bg-transparent outline-none text-sm text-slate-800 placeholder-slate-400 py-1"
          />
        </div>
        {suggestions.length > 0 && (
          <div className="card-soft-sm mt-1 flex flex-wrap gap-1.5 py-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                // preventDefault on mousedown so the input doesn't lose focus
                // before the click resolves — otherwise the input's onBlur
                // commits the partial draft and the suggestion click commits
                // on top of it, producing two wrong tags.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commit(s)}
                className="pill hover:bg-periwinkle-100 hover:text-periwinkle-700"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {errorMessage && <span className="text-xs text-error">{errorMessage}</span>}
      </div>
    );
  },
);

TagInput.displayName = 'TagInput';
export default TagInput;
