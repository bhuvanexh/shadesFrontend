import { useEffect, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useAreas } from '../../api/areas';
import { nearestArea } from '../../places/areas';
import { snapToCell } from '../../utils/personCell';
import { LOCATION_COPY } from '../../constants/profile';
import AreaPicker from '../places/AreaPicker';

const OUTSIDE_NCR = 'Shades is Delhi NCR only for now. You can still look around.';

/**
 * Pick a location as a ~1 km cell (spec §4.5; Phase 14: our own areas, no map search). Either the
 * browser's location or an area picked from our Delhi NCR list. Points are snapped to an H3 cell
 * here on the device; `onChange` only ever receives { h3Cell, label, areaKey }. The raw GPS point
 * stays in this component's memory and is never sent anywhere; the area key only names the dot.
 */
const LocationChooser = ({ value, onChange, compact = false }) => {
  const geolocation = useGeolocation();
  const areasQuery = useAreas();
  const [problem, setProblem] = useState('');
  const [snapping, setSnapping] = useState(false);

  const choose = async (point, label, areaKey) => {
    setProblem('');
    setSnapping(true);
    try {
      const { h3Cell, insideNcr } = await snapToCell(point);
      if (!insideNcr) {
        setProblem(OUTSIDE_NCR);
        return;
      }
      onChange({ h3Cell, label, areaKey: areaKey || null });
    } catch {
      setProblem('Couldn’t use that place. Try another.');
    } finally {
      setSnapping(false);
    }
  };

  // A GPS fix is named by the nearest of our areas, worked out here on the device.
  useEffect(() => {
    if (!geolocation.coords) return;
    const near = nearestArea(areasQuery.data?.areas || [], geolocation.coords, { topLevel: true });
    choose(geolocation.coords, near ? `Near ${near.label}` : 'Near you', near?.key);
    // choose is recreated each render; react only to a new GPS fix.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geolocation.coords]);

  const gpsError =
    geolocation.errorCode === 1
      ? 'Location is blocked in your browser. Pick your area from the list instead.'
      : geolocation.error
        ? 'Couldn’t get your location. Pick your area from the list instead.'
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
          <div className="acct-divider">{compact ? 'or' : 'or pick your area'}</div>
          <AreaPicker
            label={compact ? 'Search your area' : 'Your area (or the nearest one)'}
            onChange={(area) => area && choose(area, area.label, area.key)}
          />
        </>
      )}
      {(problem || gpsError) && (
        <p className="acct-note" data-tone="warn" role="alert">
          {problem || gpsError}
        </p>
      )}
      {/* The chosen-area note already says "within about 1 km", so compact shows the line once. */}
      {!(compact && value) && <p className="text-xs text-slate-500">{LOCATION_COPY}</p>}
    </div>
  );
};

export default LocationChooser;
