import { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { useAreas } from '../../api/areas';
import { searchAreas } from '../../places/areas';
import TextInput from '../inputs/TextInput';

/**
 * Pick one of our Delhi NCR areas (Phase 14). Type to filter the list on the device; nothing typed
 * is sent anywhere. `variant` matches the surrounding form: 'account' (sign-up, Settings) or 'venue'
 * (the event venue form). onChange(area | null), area = { key, label, city, lng, lat, parentKey }.
 */
const AreaPicker = ({
  value = null,
  onChange,
  label = 'Area',
  placeholder = 'e.g. Saket, Sector 62 Noida, DLF Phase 3',
  variant = 'account',
  required = false,
}) => {
  const [query, setQuery] = useState('');
  const areasQuery = useAreas();
  const areas = areasQuery.data?.areas;
  const results = useMemo(() => (areas ? searchAreas(areas, query) : []), [areas, query]);
  const venue = variant === 'venue';
  const typing = query.trim().length >= 2;

  if (value) {
    return (
      <div
        className={
          venue ? 'venue-chosen-area' : 'acct-note flex items-center justify-between gap-3'
        }
      >
        <span className="inline-flex items-center gap-2">
          <MapPin className="w-4 h-4" aria-hidden="true" />
          <strong>{value.label}</strong>
        </span>
        <button
          type="button"
          className={venue ? 'venue-link-btn' : 'btn-ghost text-xs'}
          onClick={() => onChange(null)}
        >
          Change
        </button>
      </div>
    );
  }

  const list = typing && (
    <div className={venue ? 'venue-results' : 'acct-results'} aria-label="Areas" role="list">
      {areasQuery.isLoading && (
        <p className={venue ? 'venue-note' : 'acct-status'}>Loading areas…</p>
      )}
      {areasQuery.isError && (
        <p className={venue ? 'venue-error' : 'acct-status'} data-state="error">
          Couldn’t load the areas. Check your connection and try again.
        </p>
      )}
      {results.map((a) => (
        <button
          key={a.key}
          type="button"
          role="listitem"
          className={venue ? 'venue-result' : 'acct-option inline-flex items-center gap-2'}
          onClick={() => {
            setQuery('');
            onChange(a);
          }}
        >
          {!venue && <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          <span className="truncate">{a.label}</span>
        </button>
      ))}
      {areas && !results.length && (
        <p className={venue ? 'venue-note' : 'acct-status'}>
          No area by that name. Try a nearby area or a sector number.
        </p>
      )}
    </div>
  );

  return venue ? (
    <div className="venue-area-field">
      <label>
        {label}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          required={required}
        />
      </label>
      {list}
    </div>
  ) : (
    <>
      <TextInput
        name="area-search"
        label={label}
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        autoComplete="off"
      />
      {list}
    </>
  );
};

export default AreaPicker;
