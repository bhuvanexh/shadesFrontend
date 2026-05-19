import { MapPin } from 'lucide-react';
import clsx from 'clsx';
import { formatLocationLabel } from '../../utils/locationGranularity';

const LocationLabel = ({ locationLabel, granularity, location, className }) => {
  const text = formatLocationLabel({ locationLabel, granularity, location });
  if (!text) return null;
  return (
    <span className={clsx('inline-flex items-center gap-1 text-xs text-slate-600', className)}>
      <MapPin className="w-3.5 h-3.5 text-slate-400" />
      {text}
    </span>
  );
};

export default LocationLabel;
