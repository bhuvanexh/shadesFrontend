import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// The way back from a full-screen page (a room, Rewind, the sky) to the globe, as it was left: same
// mode, filters and open card. MapShell notes the globe's address whenever it is on screen.
let globe = '';
export const rememberGlobe = (search) => {
  globe = search || '';
};

/**
 * Replaces the page instead of counting steps back through the history: a count of 0 reloads the page
 * (closing a room did that, Phase 47 to 55), and a wrong one lands on the sign-in sheet.
 */
export const globeStop = () => [{ pathname: '/', search: globe }, { replace: true }];

const useBackToGlobe = () => {
  const navigate = useNavigate();
  return useCallback(() => navigate(...globeStop()), [navigate]);
};

export default useBackToGlobe;
