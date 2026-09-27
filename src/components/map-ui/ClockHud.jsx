import COPY from '../../theme/copy';

/**
 * Live Delhi time and the band's mood line. Top-left.
 * aria-live="polite" so a screen reader hears the mood change, not every minute tick.
 */
const ClockHud = ({ clock, theme, mode }) => (
  <section
    className="map-clock sticker-surface"
    aria-live="polite"
    aria-label="Current time in Delhi"
  >
    <div className="map-clock-time">
      {clock.hm}
      <span>{clock.ap}</span>
    </div>
    <div className="map-clock-mood">
      {COPY[theme].mood}
      {mode !== 'auto' && ' (preview)'}
    </div>
  </section>
);

export default ClockHud;
