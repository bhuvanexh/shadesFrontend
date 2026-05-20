import { useEffect } from 'react';

// Auto-rotate at 0.3°/frame while idle; pause for 10s on any user interaction.
// Effect deps are [] on purpose — refs aren't reactive, and accessing
// `globeRef.current` in deps doesn't track changes. Poll until the ref is
// populated, then wire controls exactly once.
export const useGlobeControls = (globeRef) => {
  useEffect(() => {
    let cancelled = false;
    let pollId;
    let idleTimer;
    let controls;
    let onStart;

    const setup = () => {
      if (cancelled) return;
      const globe = globeRef?.current;
      if (!globe || typeof globe.controls !== 'function') {
        pollId = setTimeout(setup, 100);
        return;
      }
      controls = globe.controls();
      if (!controls) {
        pollId = setTimeout(setup, 100);
        return;
      }

      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.3;
      controls.enableDamping = true;
      controls.dampingFactor = 0.1;

      onStart = () => {
        controls.autoRotate = false;
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => {
          if (!cancelled && controls) controls.autoRotate = true;
        }, 10000);
      };
      controls.addEventListener('start', onStart);
    };

    setup();

    return () => {
      cancelled = true;
      clearTimeout(pollId);
      clearTimeout(idleTimer);
      if (controls && onStart) controls.removeEventListener('start', onStart);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export default useGlobeControls;
