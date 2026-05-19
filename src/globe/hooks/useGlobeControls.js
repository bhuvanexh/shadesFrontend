import { useEffect } from 'react';

// Auto-rotate at 0.3°/frame while idle; pause for 10s on any user interaction.
export const useGlobeControls = (globeRef) => {
  useEffect(() => {
    const globe = globeRef?.current;
    if (!globe) return undefined;
    const controls = typeof globe.controls === 'function' ? globe.controls() : null;
    if (!controls) return undefined;

    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.3;
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;

    let idleTimer;
    const onUserInteraction = () => {
      controls.autoRotate = false;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        if (controls) controls.autoRotate = true;
      }, 10000);
    };

    controls.addEventListener('start', onUserInteraction);
    return () => {
      controls.removeEventListener('start', onUserInteraction);
      clearTimeout(idleTimer);
    };
  }, [globeRef]);
};

export default useGlobeControls;
