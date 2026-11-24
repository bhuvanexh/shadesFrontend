import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * The ⋯ menu on a /b/ message (Phase 10, owner): a small popover on the button, not an inline row.
 * Portalled to <body> so the scrolling list can't clip it; opens upwards when it would run onto the
 * message box. It follows its button while the list scrolls (new messages arrive all the time) and
 * closes when the message leaves the list's view, on a click or tap outside, on Esc and on resize.
 */
const MessageMenu = ({ anchor, onClose, children }) => {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);

  // Returns false when the button is gone or scrolled out of the list.
  const place = useCallback(() => {
    if (!anchor?.isConnected || !ref.current) return false;
    const r = anchor.getBoundingClientRect();
    const log = anchor.closest('[role="log"]')?.getBoundingClientRect();
    if (log && (r.bottom < log.top || r.top > log.bottom)) return false;
    const { offsetWidth: w, offsetHeight: h } = ref.current;
    const floor = Math.min(window.innerHeight, log?.bottom ?? window.innerHeight);
    const up = r.bottom + h + 12 > floor;
    setPos({
      top: up ? r.top - h - 6 : r.bottom + 6,
      left: Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)),
    });
    return true;
  }, [anchor]);

  useLayoutEffect(() => {
    if (!place()) onClose();
  }, [place, onClose]);

  useEffect(() => {
    if (!anchor) return undefined;
    const outside = (e) => {
      if (!ref.current?.contains(e.target) && !anchor.contains(e.target)) onClose();
    };
    // Captured before the panel's own Esc handler, so Esc closes only the menu, not /b/.
    const key = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        anchor.focus();
      }
    };
    const follow = () => {
      if (!place()) onClose();
    };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', key, true);
    window.addEventListener('scroll', follow, true);
    window.addEventListener('resize', onClose);
    ref.current?.querySelector('button')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', onClose);
    };
  }, [anchor, onClose, place]);

  return createPortal(
    <div
      ref={ref}
      className="base-msg-menu"
      role="menu"
      style={pos ? { top: pos.top, left: pos.left } : { top: 0, left: 0, visibility: 'hidden' }}
    >
      {children}
    </div>,
    document.body,
  );
};

export default MessageMenu;
