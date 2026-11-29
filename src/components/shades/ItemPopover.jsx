import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';
import { appleMusicUrl } from '../../api/itunes';
import Cover from './Cover';
import { hasTile } from './coverShape';
import { placePopover } from './popoverPlacement';

const KIND_LABEL = {
  artist: 'Artist',
  album: 'Album',
  song: 'Song',
  film: 'Film',
  director: 'Director',
  book: 'Book',
  author: 'Author',
};

/**
 * A small card next to a list row (Phase 12c): the item's full title, its subtitle, a bigger
 * cover when it has one, and "Listen on Apple Music" for Apple items. Opens from the row's rectangle,
 * closes on Escape, a press outside, scrolling or resizing, and hands focus back to the row.
 * Rendered into <body>: the profile card clips its content (overflow: hidden).
 */
const ItemPopover = ({ item, shade, anchor, onClose, returnFocus }) => {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  const apple = appleMusicUrl(item);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    setPos(
      placePopover({
        anchor,
        size: { width, height },
        viewport: { width: window.innerWidth, height: window.innerHeight },
      }),
    );
  }, [anchor, item]);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    // Escape closes only this card, not the panel under it (the panel listens on the document).
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    const onPress = (e) => {
      if (ref.current?.contains(e.target)) return;
      // A press on a row's own button is a toggle there, not an "outside" press.
      if (e.target.closest?.('[data-item-trigger]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPress, true);
    window.addEventListener('resize', onClose);
    window.addEventListener('scroll', onClose, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPress, true);
      window.removeEventListener('resize', onClose);
      window.removeEventListener('scroll', onClose, true);
      returnFocus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening
  }, []);

  const withTile = hasTile(item.kind);
  return createPortal(
    <div
      ref={ref}
      className={`item-popover${shade ? ` shade-accent--${shade}` : ''}`}
      role="dialog"
      aria-label={item.title}
      tabIndex={-1}
      data-placement={pos?.placement}
      style={{
        left: pos?.left ?? 0,
        top: pos?.top ?? 0,
        visibility: pos ? 'visible' : 'hidden',
      }}
    >
      <button type="button" className="item-popover-close" aria-label="Close" onClick={onClose}>
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
      <div className="item-popover-body">
        {withTile && <Cover url={item.thumbUrl} kind={item.kind} size={88} />}
        <div className="item-popover-text">
          <p className="item-popover-kind">{KIND_LABEL[item.kind] || item.kind}</p>
          <p className="item-popover-title">{item.title}</p>
          {item.subtitle && <p className="item-popover-sub">{item.subtitle}</p>}
          {item.verified === false && <p className="item-popover-note">Added in their own words</p>}
        </div>
      </div>
      {apple && (
        <a
          className="btn-secondary btn-sm item-popover-link"
          href={apple}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink className="w-4 h-4" aria-hidden="true" /> Listen on Apple Music
        </a>
      )}
    </div>,
    document.body,
  );
};

export default ItemPopover;
