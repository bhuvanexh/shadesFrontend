import { moodFor } from '../../theme/voice';

/**
 * Live Delhi time and its time of day (Phase 38: morning, afternoon, evening, after dark; it used to
 * follow the lighting, so it read "after dark" at 2 pm on Night). Top-left.
 * aria-live="polite" so a screen reader hears the mood change, not every minute tick.
 */
const ClockHud = ({ clock }) => (
  <section className="map-clock surf" aria-live="polite" aria-label="Current time in Delhi">
    <div className="map-clock-time">
      {clock.hm}
      <span>{clock.ap}</span>
    </div>
    <div className="map-clock-mood">{moodFor(clock.hour)}</div>
  </section>
);

export default ClockHud;
