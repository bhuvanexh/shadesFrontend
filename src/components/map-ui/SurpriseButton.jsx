import { useState } from 'react';
const SurpriseButton = ({ onClick }) => {
  const [spinning, setSpinning] = useState(false);
  const handleClick = () => {
    setSpinning(true);
    window.setTimeout(() => setSpinning(false), 750);
    onClick();
  };
  return (
    <button
      type="button"
      className={`map-dice surf${spinning ? ' roll' : ''}`}
      aria-label="Surprise me"
      title="Surprise me"
      onClick={handleClick}
    >
      🎲
    </button>
  );
};
export default SurpriseButton;
