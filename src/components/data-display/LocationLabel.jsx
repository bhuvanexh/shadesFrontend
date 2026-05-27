import { MapPin } from 'lucide-react';
import clsx from 'clsx';

// Post-overhaul there's nothing to format — the backend stores a single
// human-readable place name (locationPlaceName from MapTiler) and that's
// exactly what we render. No granularity, no truncation.
const LocationLabel = ({ placeName, className }) => {
  if (!placeName) return null;
  return (
    <span className={clsx('inline-flex items-center gap-1 text-xs text-slate-600', className)}>
      <MapPin className="w-3.5 h-3.5 text-slate-400" />
      <span className="truncate">{placeName}</span>
    </span>
  );
};

export default LocationLabel;
