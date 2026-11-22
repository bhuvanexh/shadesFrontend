import { useEffect, useState } from 'react';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import TextInput from '../inputs/TextInput';
import { geoApi } from '../../api/geo';
import useDebounce from '../../hooks/useDebounce';
import { useGeolocation } from '../../hooks/useGeolocation';
import { snapToCell } from '../../utils/personCell';
import { LOCATION_COPY } from '../../constants/profile';

const OUTSIDE_NCR = 'Shades is Delhi NCR only for now. You can still look around.';

/**
 * Pick a location as a ~1 km cell (spec §4.5). GPS fixes and search results are snapped to an
 * H3 cell here on the device; `onChange` only ever receives { h3Cell, label }. The raw point
 * stays in this component's memory and is never sent anywhere.
 */
const LocationChooser = ({ value, onChange }) => {
  const geolocation = useGeolocation();
  const [query, setQuery] = useState('');
  const [problem, setProblem] = useState('');
  const [snapping, setSnapping] = useState(false);
  const debounced = useDebounce(query.trim(), 300);

  const results = useQuery({
    queryKey: ['geo-search', debounced],
    queryFn: () => geoApi.search(debounced),
    enabled: debounced.length >= 2,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });

  const choose = async (point, label) => {
    setProblem('');
    setSnapping(true);
    try {
      const { h3Cell, insideNcr } = await snapToCell(point);
      if (!insideNcr) {
        setProblem(OUTSIDE_NCR);
        return;
      }
      onChange({ h3Cell, label });
      setQuery('');
    } catch {
      setProblem('Couldn’t use that place. Try another.');
    } finally {
      setSnapping(false);
    }
  };

  useEffect(() => {
    if (geolocation.coords) choose(geolocation.coords, 'Near you');
    // choose is recreated each render; react only to a new GPS fix.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geolocation.coords]);

  const gpsError =
    geolocation.errorCode === 1
      ? 'Location is blocked in your browser. Search for your area instead.'
      : geolocation.error
        ? 'Couldn’t get your location. Search for your area instead.'
        : '';

  return (
    <div className="space-y-3">
      {value ? (
        <div className="acct-note flex items-center justify-between gap-3" role="status">
          <span className="inline-flex items-center gap-2">
            <MapPin className="w-4 h-4" aria-hidden="true" />
            <span>
              <strong>{value.label}</strong> · within about 1 km
            </span>
          </span>
          <button type="button" className="btn-ghost text-xs" onClick={() => onChange(null)}>
            Change
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="btn-primary w-full inline-flex items-center justify-center gap-2"
            onClick={geolocation.request}
            disabled={geolocation.loading || snapping}
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
            {geolocation.loading || snapping ? 'Finding your area…' : 'Use my location'}
          </button>
          <div className="acct-divider">or search</div>
          <TextInput
            name="location-search"
            label="Your area"
            placeholder="e.g. Saket, Sector 62 Noida, DLF Phase 3"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          {debounced.length >= 2 && (
            <div className="acct-results" aria-label="Places">
              {results.isFetching && (
                <p className="acct-status" data-state="checking">
                  Searching…
                </p>
              )}
              {results.isError && (
                <p className="acct-status" data-state="error">
                  Search isn’t available right now. Try “Use my location”.
                </p>
              )}
              {(results.data || []).map((place) => (
                <button
                  key={place.id}
                  type="button"
                  className="acct-option inline-flex items-center gap-2"
                  onClick={() => choose(place.coordinates, place.placeName.split(',')[0])}
                >
                  <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{place.placeName}</span>
                </button>
              ))}
              {results.isSuccess && !results.data?.length && (
                <p className="acct-status" data-state="checking">
                  No places found.
                </p>
              )}
            </div>
          )}
        </>
      )}
      {(problem || gpsError) && (
        <p className="acct-note" data-tone="warn" role="alert">
          {problem || gpsError}
        </p>
      )}
      <p className="text-xs text-slate-500">{LOCATION_COPY}</p>
    </div>
  );
};

export default LocationChooser;
