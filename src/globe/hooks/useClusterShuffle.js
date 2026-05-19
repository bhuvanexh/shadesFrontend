import { useEffect, useRef, useState } from 'react';

// Per-cluster label rotation — each cluster has its own phase offset so flips
// across clusters never synchronize. 8–12s dwell, deterministic per cluster id.
export const useClusterShuffle = (clusters) => {
  const [labels, setLabels] = useState({});
  const offsetsRef = useRef({});

  useEffect(() => {
    if (!Array.isArray(clusters) || !clusters.length) {
      setLabels({});
      return undefined;
    }

    clusters.forEach((c) => {
      if (offsetsRef.current[c.id] === undefined) {
        offsetsRef.current[c.id] = Math.random() * 4000;
      }
    });

    const tick = () => {
      const now = Date.now();
      const updated = {};
      clusters.forEach((c) => {
        const dwell = 8000 + (String(c.id).charCodeAt(0) % 5) * 1000; // 8–12s
        const phase = offsetsRef.current[c.id] || 0;
        const pool = c.labels && c.labels.length ? c.labels : [String(c.count)];
        const slot = Math.floor((now + phase) / dwell);
        const idx = ((slot % pool.length) + pool.length) % pool.length;
        updated[c.id] = pool[idx];
      });
      setLabels(updated);
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [clusters]);

  return labels;
};

export default useClusterShuffle;
