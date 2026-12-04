import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { PanelContext } from './panelContext';

// Bottom-sheet snap points on phones (spec §7.1), as fractions of the viewport height.
export const SNAPS = { peek: 0.32, half: 0.6, full: 0.92 };
const ORDER = ['peek', 'half', 'full'];

export const nearestSnap = (fraction) =>
  ORDER.reduce((best, name) =>
    Math.abs(SNAPS[name] - fraction) < Math.abs(SNAPS[best] - fraction) ? name : best,
  );

// How long the close animation runs before the panel unmounts (matches theme/motion.css).
export const PANEL_EXIT_MS = 200;
const reducedMotion = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * A panel over the persistent map: a ~420 px side panel on desktop, a bottom sheet with
 * peek / half / full snap points on phones. Drag the handle (or use Arrow keys on it) to change
 * the snap; Escape or the close button closes the panel. It slides in, and slides out before it
 * closes (Phase 10).
 *   backdrop   — desktop: dim and blur the map behind it; a click there closes the panel.
 *                'heavy' (the "find your people" sheet, Phase 23): a stronger veil on every screen size
 *   contentKey — changes when the page inside changes (e.g. /me → /me/settings): content fades in
 *   placement  — 'side' (default) or 'center': on desktop a box in the middle of the screen over a
 *                full-screen backdrop (sign-in, onboarding, welcome; Phase 36). Phones: a sheet.
 *   accent     — the centred box's edge colour (a CSS colour; default pink)
 */
const Panel = ({
  label,
  onClose,
  initialSnap = 'full',
  backdrop = false,
  contentKey,
  placement = 'side',
  accent,
  children,
}) => {
  const center = placement === 'center';
  const ref = useRef(null);
  const drag = useRef(null);
  const [snap, setSnap] = useState(initialSnap);
  const [dragHeight, setDragHeight] = useState(null);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef(null);

  const requestClose = useCallback(() => {
    if (closeTimer.current) return;
    if (reducedMotion()) {
      onClose();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      onClose();
    }, PANEL_EXIT_MS);
  }, [onClose]);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') requestClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [requestClose]);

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
    if (fraction < SNAPS.peek - 0.1) requestClose();
    else setSnap(nearestSnap(fraction));
  };
  const onHandleKey = (e) => {
    const i = ORDER.indexOf(snap);
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSnap(ORDER[Math.min(ORDER.length - 1, i + 1)]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (i === 0) requestClose();
      else setSnap(ORDER[i - 1]);
    }
  };

  return (
    <>
      {backdrop && (
        <div
          className={`shell-backdrop${backdrop === 'heavy' ? ' is-heavy' : ''}${
            center ? ' is-center' : ''
          }`}
          data-closing={closing || undefined}
          aria-hidden="true"
          onClick={requestClose}
        />
      )}
      <section
        ref={ref}
        className={`shell-panel${center ? ' is-center' : ''}`}
        data-closing={closing || undefined}
        role="dialog"
        aria-modal="false"
        aria-label={label}
        tabIndex={-1}
        data-snap={snap}
        data-dragging={dragHeight !== null}
        style={{
          '--sheet-h': dragHeight !== null ? `${dragHeight}px` : `${SNAPS[snap] * 100}dvh`,
          ...(accent && { '--box-accent': accent }),
        }}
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
          <button
            type="button"
            className="shell-icon-btn"
            aria-label="Close panel"
            onClick={requestClose}
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="shell-panel-body">
          <PanelContext.Provider value={{ snap, setSnap, close: requestClose }}>
            <div key={contentKey} className="shell-panel-content">
              {children}
            </div>
          </PanelContext.Provider>
        </div>
      </section>
    </>
  );
};

export default Panel;
