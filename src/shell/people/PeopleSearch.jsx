import { Search, X } from 'lucide-react';

/**
 * Search box for the people lists (Phase 10): filters by username as you type. Esc clears the text
 * first (and only closes the panel when it's already empty).
 */
const PeopleSearch = ({ value, onChange, placeholder = 'Search by username' }) => (
  <div className="people-search">
    <Search size={15} aria-hidden="true" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && value) {
          e.stopPropagation();
          onChange('');
        }
      }}
      placeholder={placeholder}
      aria-label="Search people by username"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      maxLength={40}
    />
    {value && (
      <button
        type="button"
        className="people-search-clear"
        aria-label="Clear search"
        onClick={() => onChange('')}
      >
        <X size={14} aria-hidden="true" />
      </button>
    )}
  </div>
);

export default PeopleSearch;
