import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const TAP_MS = 2000;

/**
 * Something that isn't here yet (Phase 10, owner): faded, no "soon" word. Hover or keyboard focus
 * shows "Coming soon"; a tap shows it for 2 seconds (phones have no hover). It stays focusable and
 * is marked aria-disabled, so screen readers hear it too. The hint is portalled to <body> so a
 * scrolling chip row can't clip it.
 */
const Soon = ({ as: Tag = 'span', hint = 'Coming soon', className = '', children, ...rest }) => {
  const ref = useRef(null);
  const timer = useRef(0);
  const id = useId();
  const [pos, setPos] = useState(null);

  const show = useCallback(() => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    // Above the element, or below it in the top band of the screen (the map's top bar sits there).
    const below = r.top < 140;
    // Keep the hint on screen near the edges.
    const x = Math.min(Math.max(r.left + r.width / 2, 64), window.innerWidth - 64);
    setPos({ x, y: below ? r.bottom : r.top, below });
  }, []);
  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    setPos(null);
  }, []);
  const tap = (event) => {
    event.preventDefault();
    show();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(hide, TAP_MS);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);
  // A fixed-position hint would drift if the page scrolls under it.
  useEffect(() => {
    if (!pos) return undefined;
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [pos, hide]);

  return (
    <>
      <Tag
        ref={ref}
        className={`soon ${className}`.trim()}
        tabIndex={0}
        aria-disabled="true"
        aria-describedby={pos ? id : undefined}
        onMouseEnter={show}
        onMouseLeave={() => !timer.current && hide()}
        onFocus={show}
        onBlur={hide}
        onClick={tap}
        {...rest}
      >
        {children}
      </Tag>
      {pos &&
        createPortal(
          <span
            id={id}
            role="tooltip"
            className={`soon-tip${pos.below ? ' is-below' : ''}`}
            style={{ left: pos.x, top: pos.y }}
          >
            {hint}
          </span>,
          document.body,
        )}
    </>
  );
};

export default Soon;
