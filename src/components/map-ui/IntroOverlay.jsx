import COPY from '../../theme/copy';

/**
 * First-visit title card. Non-interactive (pointer-events: none in CSS) so it never
 * blocks a tap while it fades.
 */
const IntroOverlay = ({ theme, visible }) => (
  <div className={`map-intro${visible ? '' : ' is-gone'}`} aria-hidden="true">
    <h1>{COPY[theme].intro}</h1>
  </div>
);

export default IntroOverlay;
