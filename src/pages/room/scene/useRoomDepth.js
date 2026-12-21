import { useEffect } from 'react';
import { parallax } from './sceneLogic';

// Event-driven: one DOM write per moving frame, no React updates and no idle animation loop.
export default function useRoomDepth(viewRef, worldRef, active) {
  useEffect(() => {
    const view = viewRef.current,
      world = worldRef.current;
    if (!view || !world) return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    let frame = 0,
      x = 0,
      y = 0;
    const draw = () => {
      frame = 0;
      const [rx, ry] = parallax(x, y);
      world.style.setProperty('--rx', `${rx}deg`);
      world.style.setProperty('--ry', `${ry}deg`);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const reset = () => {
      x = 0;
      y = 0;
      queue();
    };
    const move = (e) => {
      if (active || motion.matches || !fine.matches || document.hidden) return;
      x = (e.clientX / window.innerWidth) * 2 - 1;
      y = (e.clientY / window.innerHeight) * 2 - 1;
      queue();
    };
    const pan = () => {
      if (active || motion.matches || document.hidden) return;
      x = (view.scrollLeft / Math.max(1, view.scrollWidth - view.clientWidth)) * 2 - 1;
      y = 0;
      queue();
    };
    const visibility = () => {
      view.closest('.rs').dataset.paused = String(document.hidden);
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
    visibility();
    reset();
    view.addEventListener('pointermove', move, { passive: true });
    view.addEventListener('pointerleave', reset);
    view.addEventListener('scroll', pan, { passive: true });
    motion.addEventListener('change', reset);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelAnimationFrame(frame);
      view.removeEventListener('pointermove', move);
      view.removeEventListener('pointerleave', reset);
      view.removeEventListener('scroll', pan);
      motion.removeEventListener('change', reset);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [viewRef, worldRef, active]);
}
