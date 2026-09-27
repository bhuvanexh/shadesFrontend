import { tonightLabel } from '../../map/timeWindows';

/**
 * Time window filter. PRODUCT.md §4.3.
 *
 * The first chip's label shifts between "Tonight" and "Today" with the hour — the
 * window is identical either way, it is the honest word for it that changes.
 */
const TimeFilter = ({ active, onChange, now }) => {
  const options = [
    { id: 'tonight', label: tonightLabel(now) },
    { id: 'tomorrow', label: 'Tomorrow' },
    { id: 'weekend', label: 'This weekend' },
  ];

  return (
    <div className="map-times" role="toolbar" aria-label="When?">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          className="map-time sticker-surface"
          aria-pressed={active === o.id}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};

export default TimeFilter;
