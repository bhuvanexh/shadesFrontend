import { useEffect, useMemo, useRef, useState } from 'react';
import { Link2, MapPin, PenLine, Search } from 'lucide-react';
import { venuesApi } from '../../api/events';
import { useAreas } from '../../api/areas';
import AreaPicker from '../places/AreaPicker';
import { KIND_LABELS } from '../../events/venue';

/**
 * Where an event happens (spec §13, §14; Phase 14, 15: our own Delhi NCR places, no map search).
 *   1. Search our places (venues, malls, metro stations, landmarks…) and pick one.
 *   2. Not listed? Type it in: venue name, full address and area, all required. Two extras are
 *      optional: one of our areas (puts the event near its centre) and the exact spot (a Google Maps
 *      link or a pin, under "Optional: exact spot"). Without either, an admin places the event on
 *      the map before approving it.
 * `pin` places a draggable marker on a map: pin.start(point | null, onMove) → { move, stop }.
 * value: see events/venue.js.
 */
const VenuePicker = ({ value, onChange, pin, onPlacing, label = 'Venue', admin = false }) => {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(Boolean(value?.place && !value?.venueId));
  const [link, setLink] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const pinRef = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const areas = useAreas().data?.areas;
  const areaByKey = useMemo(() => new Map((areas || []).map((a) => [a.key, a])), [areas]);

  useEffect(() => () => pinRef.current?.stop(), []);

  // Debounced search of our places.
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
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [q]);

  const place = value?.place || null;
  const typed = adding && !value?.venueId;
  const setPlace = (patch) =>
    onChange({
      place: {
        name: '',
        address: '',
        areaKey: null,
        area: '',
        ...(valueRef.current?.place || {}),
        ...patch,
      },
    });

  // The pin moved: an exact spot. Our nearest area fills in what's still empty (never overwrites
  // what was typed or picked).
  const onPinMove = async (point) => {
    setPlace({ ...point, source: 'pin' });
    try {
      const where = await venuesApi.reverse(point);
      const now = valueRef.current?.place;
      if (now?.lng === point.lng)
        setPlace({
          ...(now.areaKey ? {} : { areaKey: where.areaKey }),
          ...(now.area?.trim() ? {} : { area: where.area }),
        });
    } catch (err) {
      setError(
        err?.response?.data?.code === 'OUTSIDE_NCR'
          ? 'That pin is outside Delhi NCR.'
          : 'Couldn’t name that spot. Pick the area yourself.',
      );
    }
  };

  const showPin = (point) => {
    if (!pin) return;
    if (pinRef.current) pinRef.current.move(point);
    else pinRef.current = pin.start(point, onPinMove);
  };

  const chooseListed = (venue) => {
    setQ('');
    setResults(null);
    setError('');
    setAdding(false);
    const chosen = {
      name: venue.name,
      area: venue.area,
      areaKey: venue.areaKey,
      address: venue.address || '',
      lng: venue.lng,
      lat: venue.lat,
      kind: venue.kind,
      source: 'saved',
    };
    onChange({ venueId: venue._id, place: chosen });
    showPin(chosen);
  };

  const startAdding = () => {
    setAdding(true);
    setError('');
    onChange({ place: { name: q.trim(), address: '', areaKey: null, area: '', source: 'manual' } });
    setQ('');
    setResults(null);
  };

  const useLink = async () => {
    setLinkBusy(true);
    setError('');
    try {
      const found = await venuesApi.link(link.trim());
      const current = valueRef.current?.place || {};
      setPlace({
        lng: found.lng,
        lat: found.lat,
        name: current.name || found.name || '',
        ...(current.areaKey ? {} : { areaKey: found.areaKey }),
        ...(current.area?.trim() ? {} : { area: found.area }),
        source: 'link',
      });
      showPin({ lng: found.lng, lat: found.lat });
      setLink('');
    } catch (err) {
      setError(err?.response?.data?.message || 'Couldn’t read that link.');
    } finally {
      setLinkBusy(false);
    }
  };

  const dropPin = () => {
    setError('');
    if (!pinRef.current && pin) pinRef.current = pin.start(place?.lng ? place : null, onPinMove);
    onPlacing?.();
  };

  const exact = place && Number.isFinite(place.lng);
  const area = place?.areaKey
    ? areaByKey.get(place.areaKey) || { key: place.areaKey, label: place.area }
    : null;

  return (
    <fieldset className="venue-picker">
      <legend>{label}</legend>

      {!typed && (
        <>
          <div className="venue-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search venues, malls, metro stations…"
              aria-label="Search venues"
              autoComplete="off"
            />
          </div>
          {busy && <p className="venue-note">Searching…</p>}
          {results && (
            <ul className="venue-results" aria-label="Venues">
              {results.venues.map((v) => (
                <li key={v._id}>
                  <button type="button" onClick={() => chooseListed(v)}>
                    <strong>{v.name}</strong>
                    <span>
                      {KIND_LABELS[v.kind] ? `${KIND_LABELS[v.kind]} · ` : ''}
                      {v.area}
                    </span>
                  </button>
                </li>
              ))}
              {!results.venues.length && <li className="venue-note">Not in our list yet.</li>}
              <li>
                <button type="button" className="venue-add" onClick={startAdding}>
                  <PenLine size={15} aria-hidden="true" />
                  <span>
                    <strong>Can’t find it? Add the venue</strong>
                    <span>Name, full address and area</span>
                  </span>
                </button>
              </li>
              {results.venues.length > 0 && <li className="venue-attrib">{results.attribution}</li>}
            </ul>
          )}
          {!results && !place && (
            <button type="button" className="venue-link-btn" onClick={startAdding}>
              Not listed? Add the venue yourself
            </button>
          )}
          {place && value?.venueId && (
            <div className="venue-chosen" aria-live="polite">
              <p>
                <strong>{place.name}</strong> · {place.area}
              </p>
              {place.address && <p className="venue-note">{place.address}</p>}
            </div>
          )}
        </>
      )}

      {typed && (
        <div className="venue-fields" aria-live="polite">
          <label>
            Venue name
            <input
              required
              maxLength={150}
              value={place?.name || ''}
              placeholder="What is this place called?"
              onChange={(e) => setPlace({ name: e.target.value })}
            />
          </label>
          <label>
            {admin ? 'Full address (only if you can’t set the spot below)' : 'Full address'}
            <textarea
              required={!admin}
              rows={2}
              maxLength={300}
              value={place?.address || ''}
              placeholder="Building, street, landmark (as you’d tell a cab driver)"
              onChange={(e) => setPlace({ address: e.target.value })}
            />
          </label>
          <label>
            {admin ? 'Area (optional)' : 'Area'}
            <input
              required={!admin}
              maxLength={120}
              value={place?.area || ''}
              placeholder="e.g. Lado Sarai, New Delhi"
              onChange={(e) => setPlace({ area: e.target.value })}
            />
          </label>
          <details className="venue-optional" open={admin || Boolean(exact || area)}>
            <summary>
              {admin
                ? 'Set the spot: Google Maps link, pin, or our area list'
                : 'Optional: match our area list and the exact spot'}
            </summary>
            <AreaPicker
              variant="venue"
              label="Nearest area from our list"
              placeholder="Type to search, e.g. Saket or Sector 62 Noida"
              value={area}
              onChange={(a) =>
                setPlace({
                  areaKey: a?.key || null,
                  ...(a && !place?.area?.trim() ? { area: a.label } : {}),
                })
              }
            />
            <div className="venue-exact">
              <p className="venue-note">
                {exact
                  ? 'Exact spot set.'
                  : 'Know the exact spot? Paste its Google Maps link or drop a pin. If not, we’ll place it on the map when we approve it.'}
              </p>
              <div className="venue-link-row">
                <Link2 size={15} aria-hidden="true" />
                <input
                  type="url"
                  inputMode="url"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="Paste the Google Maps link"
                  aria-label="Google Maps link"
                />
                <button type="button" onClick={useLink} disabled={!link.trim() || linkBusy}>
                  {linkBusy ? '…' : 'Use'}
                </button>
              </div>
              {pin && (
                <button type="button" className="venue-pin-btn" onClick={dropPin}>
                  <MapPin size={15} aria-hidden="true" />
                  {exact ? 'Adjust the pin on the map' : 'Drop a pin on the map (optional)'}
                </button>
              )}
              {pin && (
                <p className="venue-note">
                  The map has no street names, so a Google Maps link is the surest way to mark the
                  spot.
                </p>
              )}
            </div>
          </details>
          <button
            type="button"
            className="venue-link-btn"
            onClick={() => {
              setAdding(false);
              pinRef.current?.stop();
              pinRef.current = null;
              onChange(null);
            }}
          >
            Search the list instead
          </button>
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
