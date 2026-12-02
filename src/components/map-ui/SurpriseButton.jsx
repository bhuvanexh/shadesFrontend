import { useState } from 'react';
const SurpriseButton = ({ onClick, rolling = false }) => {
  const [spinning, setSpinning] = useState(false);
  const handleClick = () => {
    setSpinning(true);
    window.setTimeout(() => setSpinning(false), 750);
    onClick();
  };
  return (
    <button
      type="button"
      className={`map-dice surf${spinning ? ' roll' : ''}${rolling ? ' rolling' : ''}`}
      disabled={rolling}
      aria-label="Surprise me"
      title="Surprise me"
      onClick={handleClick}
    >
      🎲
    </button>
  );
};
export default SurpriseButton;
