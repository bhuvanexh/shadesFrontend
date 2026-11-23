import { useEffect, useRef, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { venuesApi } from '../../api/events';

/**
 * Venue search + pin (spec §13, §14): never typed coordinates. Pick a saved venue or a place from
 * search, or drop a pin and name the place. `pin` places a draggable marker on a map:
 *   pin.start(point | null, onMove) → { move(point), stop() }
 * value: see events/venue.js.
 */
const VenuePicker = ({ value, onChange, pin, onPlacing, label = 'Venue' }) => {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pinRef = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => () => pinRef.current?.stop(), []);

  // Debounced search: saved venues first, then places.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults(null);
      return undefined;
    }
    let live = true;
    const id = window.setTimeout(async () => {
      setBusy(true);
      try {
        const data = await venuesApi.search(term);
        if (live) {
          setResults(data);
          setError('');
        }
      } catch (err) {
        if (live) setError(err?.response?.data?.message || 'Search isn’t working right now.');
      } finally {
        if (live) setBusy(false);
      }
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [q]);

  // The pin moved: it's now a new place at that point; look up the area and address.
  const onPinMove = async (point) => {
    const current = valueRef.current?.place;
    const base = {
      name: current?.name || '',
      area: current?.area || '',
      address: '',
      ...point,
      source: 'pin',
    };
    onChange({ place: base });
    try {
      const where = await venuesApi.reverse(point);
      if (valueRef.current?.place?.lng === point.lng)
        onChange({ place: { ...base, area: where.area, address: where.address } });
    } catch (err) {
      setError(
        err?.response?.data?.code === 'OUTSIDE_NCR'
          ? 'That pin is outside Delhi NCR.'
          : 'Couldn’t name that spot. Type the area yourself.',
      );
    }
  };

  const showPin = (point) => {
    if (!pin) return;
    if (pinRef.current) pinRef.current.move(point);
    else pinRef.current = pin.start(point, onPinMove);
  };

  const choose = (venue, saved) => {
    setQ('');
    setResults(null);
    setError('');
    const place = {
      name: venue.name,
      area: venue.area,
      address: venue.address || '',
      lng: venue.lng,
      lat: venue.lat,
      source: saved ? 'saved' : 'search',
      providerId: venue.providerId || null,
    };
    onChange(saved ? { venueId: venue._id, place } : { place });
    showPin(place);
  };

  const dropPin = () => {
    setError('');
    if (!pinRef.current && pin) pinRef.current = pin.start(value?.place || null, onPinMove);
    onPlacing?.();
  };

  const place = value?.place;
  const editableName = place && !value?.venueId;

  return (
    <fieldset className="venue-picker">
      <legend>{label}</legend>
      <div className="venue-search">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a venue or place"
          aria-label="Search a venue or place"
          autoComplete="off"
        />
      </div>
      {busy && <p className="venue-note">Searching…</p>}
      {results && (
        <ul className="venue-results" aria-label="Venue results">
          {results.saved.map((v) => (
            <li key={`s-${v._id}`}>
              <button type="button" onClick={() => choose(v, true)}>
                <strong>{v.name}</strong>
                <span>Saved · {v.area}</span>
              </button>
            </li>
          ))}
          {results.places.map((p) => (
            <li key={`p-${p.providerId}`}>
              <button type="button" onClick={() => choose(p, false)}>
                <strong>{p.name}</strong>
                <span>{p.address}</span>
              </button>
            </li>
          ))}
          {!results.saved.length && !results.places.length && (
            <li className="venue-note">Nothing found. Try another name, or drop a pin.</li>
          )}
          {results.placesError && <li className="venue-note">{results.placesError}</li>}
          {results.places.length > 0 && <li className="venue-attrib">{results.attribution}</li>}
        </ul>
      )}
      {pin && (
        <button type="button" className="venue-pin-btn" onClick={dropPin}>
          <MapPin size={15} aria-hidden="true" />
          {place ? 'Adjust the pin on the map' : 'Drop a pin on the map instead'}
        </button>
      )}
      {place && (
        <div className="venue-chosen" aria-live="polite">
          {editableName ? (
            <div className="venue-fields">
              <label>
                Venue name
                <input
                  required
                  maxLength={150}
                  value={place.name}
                  placeholder="What is this place called?"
                  onChange={(e) => onChange({ place: { ...place, name: e.target.value } })}
                />
              </label>
              <label>
                Area
                <input
                  required
                  maxLength={100}
                  value={place.area}
                  placeholder="e.g. Hauz Khas"
                  onChange={(e) => onChange({ place: { ...place, area: e.target.value } })}
                />
              </label>
            </div>
          ) : (
            <p>
              <strong>{place.name}</strong> · {place.area}
            </p>
          )}
          {place.address && <p className="venue-note">{place.address}</p>}
        </div>
      )}
      {error && (
        <p className="venue-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
};

export default VenuePicker;
