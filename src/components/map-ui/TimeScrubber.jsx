import { dayLabel } from '../../events/time';
import { formatClock, scrubLabel, scrubTime } from '../../events/scrub';

// The time scrubber works within the selected day (spec §7.4). "This weekend" offers a
// Sat | Sun switch.
const TIME_MARKS = [0, 12, 24, 36, 48];

const TimeScrubber = ({ value, onChange, day, days = [day], onDay, count, now = new Date() }) => {
  const time = scrubTime(day, value);
  const label = scrubLabel(time, day, now);
  return (
    <div className="map-panel surf">
      <div className="map-scrub">
        {days.length > 1 && (
          <div className="map-scrub-days" role="group" aria-label="Which day">
            {days.map((d) => (
              <button key={d} type="button" aria-pressed={d === day} onClick={() => onDay?.(d)}>
                {dayLabel(d).split(' ')[0].replace(',', '')}
              </button>
            ))}
          </div>
        )}
        <div className="map-scrub-top">
          <span className="map-scrub-when">{label}</span>
          <span className="map-scrub-count">
            {count ? `${count} things on` : 'nothing on, try later'}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="48"
          step="1"
          value={value}
          aria-label="Slide through time"
          aria-valuetext={label}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <div className="map-scrub-ticks">
          {TIME_MARKS.map((step) => (
            <span key={step}>{formatClock(scrubTime(day, step))}</span>
          ))}
        </div>
      </div>
    </div>
  );
};
export default TimeScrubber;
