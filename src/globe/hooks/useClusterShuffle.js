import { useEffect, useMemo, useRef, useState } from 'react';

const shallowEq = (a, b) => {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) {
    if (a[k] !== b[k]) return false;
  }
  return true;
};

// Per-cluster label rotation. Two anti-loop measures vs. the naive version:
//  1. Effect deps key on the cluster ID set (string) and a content hash, not
//     the array reference — TanStack Query returns a new array on every
//     refetch even when contents are identical, which would otherwise restart
//     the interval and trigger a re-render every poll cycle.
//  2. The 500ms tick only calls setState if the labels object actually
//     changed (shallow equality). Otherwise we'd publish the same object
//     reference twice per second and force the parent to re-render forever.
export const useClusterShuffle = (clusters) => {
  const [labels, setLabels] = useState({});
  const offsetsRef = useRef({});
  const labelsRef = useRef({});

  // Stable key for the cluster set — changes only when ids or label content
  // change, not on every array recreation.
  const depKey = useMemo(() => {
    if (!Array.isArray(clusters) || !clusters.length) return '';
    return clusters
      .map((c) => `${c.id}:${(c.labels || []).join('|')}`)
      .join(';');
  }, [clusters]);

  // Latest clusters via ref so the tick function reads fresh data without
  // re-subscribing the effect.
  const clustersRef = useRef(clusters);
  clustersRef.current = clusters;

  useEffect(() => {
    if (!depKey) {
      if (Object.keys(labelsRef.current).length) {
        labelsRef.current = {};
        setLabels({});
      }
      return undefined;
    }

    (clustersRef.current || []).forEach((c) => {
      if (offsetsRef.current[c.id] === undefined) {
        offsetsRef.current[c.id] = Math.random() * 4000;
      }
    });

    const tick = () => {
      const now = Date.now();
      const updated = {};
      (clustersRef.current || []).forEach((c) => {
        const dwell = 8000 + (String(c.id).charCodeAt(0) % 5) * 1000; // 8–12s
        const phase = offsetsRef.current[c.id] || 0;
        const pool = c.labels && c.labels.length ? c.labels : [String(c.count)];
        const slot = Math.floor((now + phase) / dwell);
        const idx = ((slot % pool.length) + pool.length) % pool.length;
        updated[c.id] = pool[idx];
      });
      if (!shallowEq(labelsRef.current, updated)) {
        labelsRef.current = updated;
        setLabels(updated);
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [depKey]);

  return labels;
};

export default useClusterShuffle;
