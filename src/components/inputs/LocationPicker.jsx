import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import clsx from 'clsx';
import { MapPin, Locate, Search } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useGeoSearch, geoApi } from '../../api/geo';
import { DEFAULT_LOCATION } from '../../utils/constants';
import useTimeTheme from '../../theme/useTimeTheme';
import { isDark } from '../../theme/palettes';

const STYLE_URL = (key, dark) =>
  `https://api.maptiler.com/maps/basic-v2${dark ? '-dark' : ''}/style.json?key=${key}`;

// LocationPicker — replaces the old LocationInput's granularity-pill UX with
// an interactive MapLibre + MapTiler map. The user's literal pin IS the
// location; precision is whatever zoom they choose. See PRODUCT.md §4.2.
//
// Controlled component. `value` and `onChange` carry `{ lng, lat, placeName }`.
// Initial mount uses Delhi (DEFAULT_LOCATION) if no value supplied.
const LocationPicker = ({
  value,
  onChange,
  label = 'Where are you',
  error,
  className,
  onLocateRequest, // optional — Register page wires this to useGeolocation
}) => {
  const containerRef = useRef(null);
  const { theme } = useTimeTheme();
  const dark = isDark(theme);
  const styleDarkRef = useRef(dark);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const reverseTimerRef = useRef(null);
  const errorMessage = typeof error === 'string' ? error : error?.message;

  const initial = useMemo(() => value || DEFAULT_LOCATION, []); // capture once
  const initialZoom = value ? 12 : 4;

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedTerm = useDebounce(searchTerm, 300);
  const { data: searchResults = [] } = useGeoSearch(
    debouncedTerm,
    value ? [value.lng, value.lat] : undefined,
  );

  const apiKey = import.meta.env.VITE_MAPTILER_API_KEY;

  // Mount the map once. All subsequent updates go through setMarker/flyTo
  // imperatively — we don't unmount the map on every value change.
  useEffect(() => {
    if (!containerRef.current || !apiKey) return undefined;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL(apiKey, dark),
      center: [initial.lng, initial.lat],
      zoom: initialZoom,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    );

    const marker = new maplibregl.Marker({ color: '#FF8B73', draggable: true })
      .setLngLat([initial.lng, initial.lat])
      .addTo(map);

    const commit = (lngLat) => {
      onChange?.({ lng: lngLat.lng, lat: lngLat.lat, placeName: value?.placeName || '' });
      // Reverse-geocode after a short pause — drag handlers fire on every
      // mouse move and would otherwise hammer /geo/reverse.
      clearTimeout(reverseTimerRef.current);
      reverseTimerRef.current = setTimeout(async () => {
        try {
          const res = await geoApi.reverse(lngLat.lng, lngLat.lat);
          if (res?.placeName) {
            onChange?.({ lng: lngLat.lng, lat: lngLat.lat, placeName: res.placeName });
          }
        } catch {
          // Network/quotas — leave the placeName as-is. User can still submit.
        }
      }, 500);
    };

    marker.on('dragend', () => commit(marker.getLngLat()));
    map.on('click', (e) => {
      marker.setLngLat(e.lngLat);
      commit(e.lngLat);
    });

    mapRef.current = map;
    styleDarkRef.current = dark;
    markerRef.current = marker;

    return () => {
      clearTimeout(reverseTimerRef.current);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  // This form map has only a DOM marker. Swapping the provider's light/dark
  // basemap preserves the chosen pin, camera and form state.
  useEffect(() => {
    if (!mapRef.current || styleDarkRef.current === dark) return;
    styleDarkRef.current = dark;
    mapRef.current.setStyle(STYLE_URL(apiKey, dark));
  }, [apiKey, dark]);

  // Externally-driven value changes (geolocation result, search pick, parent
  // form reset). Keep the marker in sync without re-creating the map.
  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !value) return;
    const { lng, lat } = value;
    const current = markerRef.current.getLngLat();
    if (Math.abs(current.lng - lng) < 1e-6 && Math.abs(current.lat - lat) < 1e-6) return;
    markerRef.current.setLngLat([lng, lat]);
    mapRef.current.flyTo({ center: [lng, lat], zoom: Math.max(mapRef.current.getZoom(), 11), duration: 600 });
  }, [value?.lng, value?.lat]);

  const handleSearchPick = (result) => {
    setSearchTerm('');
    onChange?.({
      lng: result.coordinates.lng,
      lat: result.coordinates.lat,
      placeName: result.placeName,
    });
  };

  return (
    <div className={clsx('flex flex-col gap-2', className)}>
      {label && (
        <span className="text-xs uppercase tracking-wider text-slate-400">{label}</span>
      )}

      {!apiKey ? (
        <div className="card-soft-sm text-sm text-error">
          VITE_MAPTILER_API_KEY is not set. The location picker needs a MapTiler key — see frontend/.env.example.
        </div>
      ) : (
        <div className="relative">
          {/* Search field overlay */}
          <div className="absolute top-2 left-2 right-14 z-10">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search for a place"
                className="input-soft pl-9 py-2 text-sm bg-white/95 backdrop-blur"
              />
            </div>
            {searchResults.length > 0 && (
              <div className="mt-1 card-soft-sm py-1 max-h-56 overflow-y-auto scrollbar-soft">
                {searchResults.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSearchPick(r)}
                    className="block w-full text-left px-3 py-2 text-sm text-slate-800 hover:bg-periwinkle-50 rounded-soft-xs"
                  >
                    {r.placeName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* "Use my location" button */}
          {onLocateRequest && (
            <button
              type="button"
              onClick={onLocateRequest}
              title="Use my current location"
              className="absolute top-2 right-2 z-10 w-9 h-9 rounded-full bg-white/95 backdrop-blur shadow-soft flex items-center justify-center text-slate-600 hover:text-periwinkle-600"
            >
              <Locate className="w-4 h-4" />
            </button>
          )}

          <div
            ref={containerRef}
            className="w-full h-72 md:h-80 rounded-soft-sm overflow-hidden border border-cream-200"
          />
        </div>
      )}

      <div className="flex items-start gap-2 text-sm text-slate-600">
        <MapPin className="w-4 h-4 mt-0.5 text-coral-400 flex-shrink-0" />
        <span className="min-w-0 break-words">
          {value?.placeName || 'Drop a pin or search above'}
        </span>
      </div>

      {errorMessage && <span className="text-xs text-error">{errorMessage}</span>}
    </div>
  );
};

export default LocationPicker;
