import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Flag, Reply, Share2, Sparkle, Users, X } from 'lucide-react';
import StarIcon from './StarIcon';
import { starImageUrl, useCatchStar, useReportStar } from '../../api/stars';
import { fetchPublicPng, sharePng } from '../../api/share';
import { ago, caughtBy, textParts } from './skyLogic';
import { coverFor } from '../../utils/coverSize';

// A caught star (Phase 43): the meteor curves into the middle of the screen, flares, and the message
// unfolds out of the light, with a small constellation drawn around it. Not a panel, not a card.
// Reduced motion: the message simply fades in.

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const FLY_MS = 680;

/** Six stable points around the message for the constellation (percent of its box). */
const constellation = (id) => {
  let h = 2166136261;
  const next = () => {
    for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 2246822507) >>> 0;
    return (h % 1000) / 1000;
  };
  const edge = [
    [4 + next() * 14, 6 + next() * 16],
    [30 + next() * 20, 0 + next() * 8],
    [78 + next() * 18, 4 + next() * 14],
    [90 + next() * 8, 52 + next() * 24],
    [60 + next() * 22, 96 + next() * 4],
    [0 + next() * 6, 84 + next() * 14],
  ];
  return edge;
};

const Text = ({ text }) =>
  textParts(text).map((p, i) =>
    p.href ? (
      <a key={i} href={p.href} target="_blank" rel="noopener noreferrer nofollow ugc">
        {p.text}
      </a>
    ) : (
      <span key={i}>{p.text}</span>
    ),
  );

/**
 * Letters that drift in one after another. Words stay whole (a word never breaks across lines);
 * screen readers get the title once, as text.
 */
const Letters = ({ text }) => {
  let n = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => [
          w > 0 && ' ',
          <span key={w} className="sky-word">
            {[...word].map((ch, i) => {
              n += 1;
              return (
                <span key={i} className="sky-letter" style={{ '--i': Math.min(n, 40) }}>
                  {ch}
                </span>
              );
            })}
          </span>,
        ])}
      </span>
    </>
  );
};

const Reveal = ({ shot, onClose, onAnother, onReply, canCatchMore }) => {
  const reduced = useMemo(reducedMotion, []);
  const catchStar = useCatchStar();
  const report = useReportStar();
  const [phase, setPhase] = useState(reduced ? 'open' : 'fly');
  const [reported, setReported] = useState(false);
  const [sharing, setSharing] = useState(false);
  const orbRef = useRef(null);
  const firstAction = useRef(null);
  const dialogRef = useRef(null);
  const star = shot.saved || catchStar.data;
  const gone = !shot.saved && catchStar.isError;

  useEffect(() => {
    if (!shot.saved) catchStar.mutate(shot.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one catch per shot
  }, [shot.id]);

  // The flight: from where it was caught to the middle, along a gentle curve.
  useLayoutEffect(() => {
    if (reduced || !orbRef.current) return undefined;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.42;
    const midX = (shot.x + cx) / 2 + shot.dy * 90;
    const midY = (shot.y + cy) / 2 - Math.abs(shot.dx) * 70;
    const at = (x, y, s) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
    const anim = orbRef.current.animate(
      [
        { transform: at(shot.x, shot.y, 0.7) },
        { transform: at(midX, midY, 1), offset: 0.55 },
        { transform: at(cx, cy, 1.5) },
      ],
      { duration: FLY_MS, easing: 'cubic-bezier(0.45, 0, 0.2, 1)', fill: 'forwards' },
    );
    anim.onfinish = () => setPhase('flare');
    return () => anim.cancel();
  }, [reduced, shot]);

  useEffect(() => {
    if (phase !== 'flare') return undefined;
    const t = window.setTimeout(() => setPhase('open'), 260);
    return () => window.clearTimeout(t);
  }, [phase]);

  const ready = phase === 'open' && (star || gone);
  useEffect(() => {
    if (ready) firstAction.current?.focus({ preventScroll: true });
  }, [ready]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const f = [...dialogRef.current.querySelectorAll('button, a[href]')];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const share = async () => {
    setSharing(true);
    try {
      const blob = await fetchPublicPng(starImageUrl(star.id));
      const via = await sharePng(blob, {
        filename: 'shades-shooting-star.png',
        title: 'A shooting star over Delhi',
        text: `“${star.title}” — I caught a shooting star on Shades`,
        url: `${window.location.origin}/sky/${star.id}`,
      });
      if (via === 'downloaded') toast.success('Saved. Share it anywhere.');
    } catch {
      toast.error('Couldn’t get the picture. Try again.');
    } finally {
      setSharing(false);
    }
  };

  const doReport = async () => {
    if (!window.confirm('Report this star? Three reports take it out of the sky.')) return;
    try {
      await report.mutateAsync(star.id);
      setReported(true);
    } catch {
      toast.error('Couldn’t report this star. Try again.');
    }
  };

  const points = constellation(shot.id);
  const path = points.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <div
      ref={dialogRef}
      className={`sky-reveal is-${phase}`}
      role="dialog"
      aria-modal="true"
      aria-label={star ? `A shooting star: ${star.title}` : 'Catching a star'}
      style={{ '--star-head': shot.color.head, '--star-tail': shot.color.tail }}
    >
      <button
        type="button"
        className="sky-reveal-dim"
        aria-label="Back to the sky"
        onClick={onClose}
      />
      {!reduced && (
        <div className="sky-orb" ref={orbRef} aria-hidden="true">
          <span className="sky-orb-core" />
          <span className="sky-orb-ring" />
        </div>
      )}
      {phase === 'open' && !ready && <div className="sky-wait" aria-hidden="true" />}
      {ready && (
        <div
          className="sky-msg"
          // The line, the meta and the buttons follow once the title has drifted in.
          style={{ '--after': `${Math.min(star?.title.length || 10, 40) * 22 + 180}ms` }}
        >
          <button
            type="button"
            className="sky-reveal-icon sky-reveal-back"
            onClick={onClose}
            aria-label="Back to the sky"
            title="Back to the sky"
          >
            <X size={19} />
          </button>
          {star && !gone && (
            <div className="sky-reveal-tools">
              <button
                type="button"
                className="sky-reveal-icon"
                onClick={share}
                disabled={sharing || new Date(star.expiresAt) <= new Date()}
                aria-label="Share this star"
                title="Share"
              >
                <Share2 size={17} />
              </button>
              {!star.mine && (
                <button
                  type="button"
                  className="sky-reveal-icon"
                  onClick={doReport}
                  disabled={
                    reported || star.you?.reported || new Date(star.expiresAt) <= new Date()
                  }
                  aria-label={reported || star.you?.reported ? 'Reported' : 'Report this star'}
                  title={reported || star.you?.reported ? 'Reported' : 'Report'}
                >
                  <Flag size={17} />
                </button>
              )}
            </div>
          )}
          <svg
            className="sky-const"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline points={`${path} ${points[0][0]},${points[0][1]}`} pathLength="1" />
          </svg>
          {/* The stars of the constellation are round dots, not stretched SVG circles. */}
          {points.map(([x, y], i) => (
            <span
              key={i}
              className="sky-const-star"
              aria-hidden="true"
              style={{ left: `${x}%`, top: `${y}%`, '--i': i }}
            />
          ))}
          {gone ? (
            <>
              <p className="sky-msg-kicker">gone</p>
              <h2 className="sky-msg-title">It burnt out before you got there.</h2>
              <p className="sky-msg-line">Plenty more are up there.</p>
            </>
          ) : (
            <>
              <p className="sky-msg-kicker">
                <StarIcon kind={star.item?.kind} size={14} />
                {star.kind === 'recommend'
                  ? `a ${star.item?.kind} recommendation`
                  : star.mine
                    ? 'your star'
                    : 'a message'}
              </p>
              <p className="sky-msg-age">Fell {ago(star.createdAt)}</p>
              {star.item?.thumbUrl && (
                <img className="sky-reveal-cover" src={coverFor(star.item.thumbUrl, 160)} alt="" />
              )}
              <h2 className="sky-msg-title">
                <Letters text={star.title} />
              </h2>
              {star.item?.subtitle && <p className="sky-msg-subtitle">{star.item.subtitle}</p>}
              {star.line && (
                <p className="sky-msg-line">
                  <Text text={star.line} />
                </p>
              )}
              <p className="sky-msg-meta">
                <Users size={13} aria-hidden="true" /> {caughtBy(star.catches)}
                {new Date(star.expiresAt) <= new Date() ? ' · burnt out' : ''}
              </p>
            </>
          )}
          <div className="sky-msg-actions">
            {canCatchMore && (
              <button type="button" className="sky-btn" ref={firstAction} onClick={onAnother}>
                <Sparkle size={16} aria-hidden="true" /> Catch another
              </button>
            )}
            <button
              type="button"
              className="sky-btn is-primary"
              ref={canCatchMore ? undefined : firstAction}
              onClick={onReply}
            >
              <Reply size={16} aria-hidden="true" /> {gone ? 'Shoot a star' : 'Shoot one back'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reveal;
