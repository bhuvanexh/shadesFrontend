import { useEffect, useMemo, useRef, useState } from 'react';
import { Link2, MapPin, Search } from 'lucide-react';
import { venuesApi } from '../../api/events';
import { useAreas } from '../../api/areas';
import { searchAreas } from '../../places/areas';
import { KIND_LABELS } from '../../events/venue';
import { mapsUrl, parseCoordinates } from '../../events/coordinates';

/**
 * Where an event happens (spec §13, §14; Phase 15: address first).
 * The name, full address and area are always on show, typed in. Under a collapsed "Optional" section:
 *   - search our places (venues, malls, metro stations…) and pick one: it fills the fields and the spot;
 *   - the same box also finds one of our areas (when the venue isn't listed): it sets the area and
 *     puts the event near its centre.
 * A Google Maps link sits with the fields (optional). For admins there is also a box to paste
 * coordinates (latitude, longitude; Phase 35: the admin pin map is gone).
 * Without a spot an admin sets the exact spot before approving the event. `admin`: the address and
 * area are optional when a place or a spot is set (the server enforces the real rules).
 * `pin` shows a marker on the main map when a listed place is picked: pin.start(point, onMove) →
 * { move, stop } (the public Submit page).
 * value: see events/venue.js.
 */
const VenuePicker = ({
  value,
  onChange,
  pin,
  label = 'Venue',
  admin = false,
  openWhen = false, // open the optional section (e.g. an event that still needs a spot)
}) => {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const [coords, setCoords] = useState('');
  const [coordsBusy, setCoordsBusy] = useState(false);
  const [coordsNote, setCoordsNote] = useState('');
  const pinRef = useRef(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const areas = useAreas().data?.areas;
  const areaMatches = useMemo(
    () => (areas && q.trim().length >= 2 ? searchAreas(areas, q, 4) : []),
    [areas, q],
  );
  const areaByKey = useMemo(() => new Map((areas || []).map((a) => [a.key, a])), [areas]);

  useEffect(() => () => pinRef.current?.stop(), []);
  useEffect(() => {
    if (openWhen) setOpen(true);
  }, [openWhen]);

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
  const listed = Boolean(value?.venueId);
  const exact = place && Number.isFinite(place.lng);
  const area = place?.areaKey
    ? areaByKey.get(place.areaKey) || { key: place.areaKey, label: place.area }
    : null;

  // Change the typed details. Editing the name or area makes it the person's own venue (the listed
  // place's spot is kept); editing the address keeps the listed place.
  const setPlace = (patch, { keepListed = false } = {}) => {
    const current = valueRef.current;
    onChange({
      ...(keepListed && current?.venueId ? { venueId: current.venueId } : {}),
      place: {
        name: '',
        address: '',
        areaKey: null,
        area: '',
        ...(current?.place || {}),
        ...patch,
      },
    });
  };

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

  // A place from our list fills the fields and the spot; they can still edit the address.
  const chooseListed = (venue) => {
    setQ('');
    setResults(null);
    setError('');
    const current = valueRef.current?.place || {};
    const chosen = {
      name: venue.name,
      area: venue.area,
      areaKey: venue.areaKey,
      address: venue.address || current.address || '',
      lng: venue.lng,
      lat: venue.lat,
      kind: venue.kind,
      source: 'saved',
    };
    onChange({ venueId: venue._id, place: chosen });
    showPin(chosen);
  };

  // An area from our list: the area text and a spot near its centre (the exact spot comes later).
  const chooseArea = (a) => {
    setQ('');
    setResults(null);
    setPlace(
      {
        areaKey: a.key,
        ...(valueRef.current?.place?.area?.trim() ? {} : { area: a.label }),
      },
      { keepListed: true },
    );
  };

  // Stop using the listed place: keep what's typed, drop its spot.
  const unlist = () => {
    pinRef.current?.stop();
    pinRef.current = null;
    const rest = { ...(valueRef.current?.place || {}), source: 'manual' };
    delete rest.lng;
    delete rest.lat;
    onChange({ place: rest });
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
      setError(
        err?.response?.data?.message ||
          (err?.code === 'ECONNABORTED'
            ? 'That link is taking too long. Try again, or paste the coordinates instead.'
            : 'Couldn’t read that link.'),
      );
    } finally {
      setLinkBusy(false);
    }
  };

  // Admin: pasted coordinates (latitude, longitude). The server must place it inside Delhi NCR (it
  // names our nearest area on the way); nothing is set until that succeeds.
  const applyCoords = async () => {
    setError('');
    setCoordsNote('');
    const parsed = parseCoordinates(coords);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    setCoordsBusy(true);
    try {
      const where = await venuesApi.reverse({ lng: parsed.lng, lat: parsed.lat });
      const current = valueRef.current?.place || {};
      setPlace({
        lng: parsed.lng,
        lat: parsed.lat,
        source: 'pin',
        ...(current.areaKey ? {} : { areaKey: where.areaKey }),
        ...(current.area?.trim() ? {} : { area: where.area }),
      });
      setCoords('');
      if (parsed.swapped) setCoordsNote('That looked like longitude, latitude, so I flipped it.');
    } catch (err) {
      setError(
        err?.response?.data?.code === 'OUTSIDE_NCR'
          ? 'Those coordinates are outside Delhi NCR.'
          : err?.response?.data?.message || 'Couldn’t check those coordinates.',
      );
    } finally {
      setCoordsBusy(false);
    }
  };

  return (
    <fieldset className="venue-picker">
      <legend>{label}</legend>

      <div className="venue-fields">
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
          {admin ? 'Full address (optional if you set the spot below)' : 'Full address'}
          <textarea
            required={!admin}
            rows={2}
            maxLength={300}
            value={place?.address || ''}
            placeholder="Building, street, landmark (as you’d tell a cab driver)"
            onChange={(e) => setPlace({ address: e.target.value }, { keepListed: true })}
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

        <div className="venue-link-field">
          <label htmlFor="venue-maps-link">Google Maps link (optional)</label>
          <div className="venue-link-row">
            <Link2 size={15} aria-hidden="true" />
            <input
              id="venue-maps-link"
              type="url"
              inputMode="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Paste the venue’s Google Maps link"
            />
            <button
              type="button"
              onClick={useLink}
              disabled={!link.trim() || linkBusy}
              aria-busy={linkBusy || undefined}
            >
              {linkBusy ? '…' : 'Use'}
            </button>
          </div>
          {exact && !admin && <p className="venue-note">Exact spot set from the link.</p>}
        </div>

        {admin && (
          <div className="venue-link-field">
            <label htmlFor="venue-coords">Coordinates (latitude, longitude)</label>
            <div className="venue-link-row">
              <MapPin size={15} aria-hidden="true" />
              <input
                id="venue-coords"
                inputMode="decimal"
                value={coords}
                onChange={(e) => setCoords(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    applyCoords();
                  }
                }}
                placeholder="28.5245, 77.2066 (right-click in Google Maps)"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={applyCoords}
                disabled={!coords.trim() || coordsBusy}
                aria-busy={coordsBusy || undefined}
              >
                {coordsBusy ? '…' : 'Use'}
              </button>
            </div>
            {exact && (
              <p className="venue-note">
                Spot set: {Number(place.lat).toFixed(5)}, {Number(place.lng).toFixed(5)} ·{' '}
                <a href={mapsUrl(place)} target="_blank" rel="noreferrer noopener">
                  Open in Google Maps ↗
                </a>
              </p>
            )}
            {coordsNote && <p className="venue-note">{coordsNote}</p>}
          </div>
        )}

        <details
          className="venue-optional"
          open={open}
          onToggle={(e) => setOpen(e.currentTarget.open)}
        >
          <summary>Optional: find it on our list</summary>

          <div className="venue-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search a venue, mall, metro station or area…"
              aria-label="Search our venues and areas"
              autoComplete="off"
            />
          </div>
          {busy && <p className="venue-note">Searching…</p>}
          {results && (
            <ul className="venue-results" aria-label="Venues and areas">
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
              {areaMatches.map((a) => (
                <li key={a.key}>
                  <button type="button" onClick={() => chooseArea(a)}>
                    <strong>{a.label}</strong>
                    <span>Area · we’ll place it near here</span>
                  </button>
                </li>
              ))}
              {!results.venues.length && !areaMatches.length && (
                <li className="venue-note">
                  Not in our list. Just fill in the details above; the closest area helps.
                </li>
              )}
              {results.venues.length > 0 && <li className="venue-attrib">{results.attribution}</li>}
            </ul>
          )}
          {listed && (
            <div className="venue-chosen" aria-live="polite">
              <p>
                Using our listed place <strong>{place?.name}</strong>.{' '}
                <button type="button" className="venue-link-btn" onClick={unlist}>
                  Use my own details instead
                </button>
              </p>
            </div>
          )}
          {!listed && area && (
            <div className="venue-chosen-area">
              <span>
                Near <strong>{area.label}</strong>
              </span>
              <button
                type="button"
                className="venue-link-btn"
                onClick={() => setPlace({ areaKey: null })}
              >
                Remove
              </button>
            </div>
          )}
        </details>
      </div>

      {error && (
        <p className="venue-error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
};

export default VenuePicker;
