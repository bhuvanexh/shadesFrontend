import { VIBES } from '../../constants/vibes';
const VibePicker = ({ active, onChange }) => (
  <div className="map-vibes" role="toolbar" aria-label="Choose a vibe">
    {VIBES.map((vibe) => <button key={vibe.id} type="button" className="map-vibe surf" aria-pressed={active === vibe.id} onClick={() => onChange(active === vibe.id ? null : vibe.id)}>
      <span aria-hidden="true">{vibe.emoji} </span>{vibe.label}
    </button>)}
  </div>
);
export default VibePicker;
