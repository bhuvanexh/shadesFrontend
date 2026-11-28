/**
 * The card shown when the lighting is switched to Day, rendered through react-hot-toast's custom
 * toast (see useTimeTheme.js). The image is decorative (the words say it all), so it has an empty
 * alt. Styles in theme/motion.css.
 */
const BrightModeToast = ({ visible }) => (
  <div className="bright-toast surf" data-visible={visible}>
    <img
      className="bright-toast-img"
      src="/assets/brightmode.jpg"
      alt=""
      width="56"
      height="56"
      decoding="async"
    />
    <span className="bright-toast-text">Bright mode</span>
  </div>
);

export default BrightModeToast;
