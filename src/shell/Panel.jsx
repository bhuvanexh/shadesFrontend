import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PanelContext } from './panelContext';

// Bottom-sheet snap points on phones (spec §7.1), as fractions of the viewport height.
export const SNAPS = { peek: 0.32, half: 0.6, full: 0.92 };
const ORDER = ['peek', 'half', 'full'];

export const nearestSnap = (fraction) =>
  ORDER.reduce((best, name) =>
    Math.abs(SNAPS[name] - fraction) < Math.abs(SNAPS[best] - fraction) ? name : best,
  );

/**
 * A panel over the persistent map: a ~420 px side panel on desktop, a bottom sheet with
 * peek / half / full snap points on phones. Drag the handle (or use Arrow keys on it) to change
 * the snap; Escape or the close button closes the panel.
 */
const Panel = ({ label, onClose, initialSnap = 'full', children }) => {
  const ref = useRef(null);
  const drag = useRef(null);
  const [snap, setSnap] = useState(initialSnap);
  const [dragHeight, setDragHeight] = useState(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onPointerDown = (e) => {
    drag.current = { startY: e.clientY, startH: ref.current.getBoundingClientRect().height };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const h = Math.max(80, drag.current.startH + (drag.current.startY - e.clientY));
    setDragHeight(Math.min(h, window.innerHeight * SNAPS.full));
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    const moved = dragHeight !== null;
    drag.current = null;
    if (!moved) {
      // A tap on the handle toggles between half and full.
      setSnap((s) => (s === 'full' ? 'half' : 'full'));
      return;
    }
    const fraction = dragHeight / window.innerHeight;
    setDragHeight(null);
    if (fraction < SNAPS.peek - 0.1) onClose();
    else setSnap(nearestSnap(fraction));
  };
  const onHandleKey = (e) => {
    const i = ORDER.indexOf(snap);
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSnap(ORDER[Math.min(ORDER.length - 1, i + 1)]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (i === 0) onClose();
      else setSnap(ORDER[i - 1]);
    }
  };

  return (
    <section
      ref={ref}
      className="shell-panel"
      role="dialog"
      aria-modal="false"
      aria-label={label}
      tabIndex={-1}
      data-snap={snap}
      data-dragging={dragHeight !== null}
      style={{ '--sheet-h': dragHeight !== null ? `${dragHeight}px` : `${SNAPS[snap] * 100}dvh` }}
    >
      <div className="shell-panel-head">
        <button
          type="button"
          className="shell-panel-handle"
          aria-label={`Resize panel (now ${snap}). Use arrow keys.`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onHandleKey}
        >
          <span />
        </button>
        <button type="button" className="shell-icon-btn" aria-label="Close panel" onClick={onClose}>
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
      <div className="shell-panel-body">
        <PanelContext.Provider value={{ snap, setSnap }}>{children}</PanelContext.Provider>
      </div>
    </section>
  );
};

export default Panel;
