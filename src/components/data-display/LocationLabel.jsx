import { MapPin } from 'lucide-react';
import clsx from 'clsx';

// v3: a person's location is a ~1 km area named by the server (e.g. "Saket"), never a point.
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
