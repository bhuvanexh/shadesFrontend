import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PenLine, Plus } from 'lucide-react';
import ItemPopover from '../../components/shades/ItemPopover';
import { roomWalls, tiltFor } from './roomLogic';

// The room itself (Phase 42): three walls made from someone's shades. Phones swipe between them;
// desktop shows all three. Tapping a thing opens the same small card as the shade lists.
// Covers load lazily at the sizes the catalogue already has.

const Wall = ({ wall, editable, onOpen }) => (
  <section className={`room-wall is-${wall.look}`} aria-label={wall.label}>
    <header className="room-wall-head">
      <h3>{wall.label}</h3>
      {editable && !wall.empty && (
        <Link
          to={`/shades/${wall.shade}/edit`}
          className="room-edit"
          aria-label={`Edit ${wall.label}`}
        >
          <PenLine size={14} aria-hidden="true" /> Edit
        </Link>
      )}
    </header>
    {wall.empty ? (
      <div className="room-empty">
        <span className="room-frame" aria-hidden="true" />
        {editable ? (
          <Link to={`/shades/${wall.shade}/edit`} className="room-add">
            <Plus size={16} aria-hidden="true" /> {wall.add}
          </Link>
        ) : (
          <p>Nothing here yet.</p>
        )}
      </div>
    ) : (
      <>
        <div className="room-items">
          {wall.covers.map((c) => (
            <button
              key={c.key}
              type="button"
              className="room-item"
              style={{ '--tilt': `${tiltFor(c.title)}deg` }}
              aria-label={`${c.title}${c.subtitle ? `, ${c.subtitle}` : ''}`}
              onClick={(e) => onOpen(e.currentTarget, c.item, wall.shade)}
            >
              {c.thumbUrl ? (
                <img
                  src={c.thumbUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="room-noart">{c.title}</span>
              )}
            </button>
          ))}
        </div>
        <span className="room-surface" aria-hidden="true" />
        {wall.names.length > 0 && (
          <ul className="room-names">
            {wall.names.map((n) => (
              <li key={n.key}>
                <button type="button" onClick={(e) => onOpen(e.currentTarget, n.item, wall.shade)}>
                  {n.title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </>
    )}
  </section>
);

const RoomWalls = ({ profile, editable = false }) => {
  const walls = roomWalls(profile);
  const [open, setOpen] = useState(null);
  const lastTrigger = useRef(null);
  const onOpen = (button, item, shade) => {
    if (!item) return;
    lastTrigger.current = button;
    setOpen((cur) =>
      cur?.item === item ? null : { item, shade, anchor: button.getBoundingClientRect() },
    );
  };
  return (
    <>
      <div className="room-walls" aria-label="Their room">
        {walls.map((wall) => (
          <Wall key={wall.shade} wall={wall} editable={editable} onOpen={onOpen} />
        ))}
      </div>
      {open && (
        <ItemPopover
          item={open.item}
          shade={open.shade}
          anchor={open.anchor}
          onClose={() => setOpen(null)}
          returnFocus={() => lastTrigger.current?.focus({ preventScroll: true })}
        />
      )}
    </>
  );
};

export default RoomWalls;
