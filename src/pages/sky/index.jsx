import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Orbit, Send, Sparkle, X } from 'lucide-react';
import { useCaughtStars, useMyStars, useSky } from '../../api/stars';
import { useMapControls } from '../../shell/mapControls';
import createMeteors, { colorFor } from './meteors';
import Reveal from './Reveal';
import Composer from './Composer';
import Constellation from './Constellation';
import { burnsOut, caughtBy, skyCount } from './skyLogic';
import useBackToGlobe from '../../shell/backToGlobe';
import './sky.css';

// Shooting stars (Phase 43, spec §7.6). The one map pulls back to the whole Earth, swaying slowly
// over India, and messages from people in Delhi cross the sky in front of it. Tap one (or "Catch
// one") and it opens in the middle of the screen; "Send a star" launches your own. No account needed.

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const HINT_KEY = 'shades_sky_hint_v1';

/** Your star leaving: the title shrinks into a spark that shoots off into the sky. */
const Launch = ({ from, text, onDone }) => {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) {
      onDone();
      return undefined;
    }
    const x0 = from ? from.left + from.width / 2 : window.innerWidth / 2;
    const y0 = from ? from.top + from.height / 2 : window.innerHeight * 0.7;
    const x1 = window.innerWidth + 80;
    const y1 = -80;
    const at = (x, y, s) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
    const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
    el.style.setProperty('--angle', `${angle}deg`);
    const anim = el.animate(
      [
        { transform: at(x0, y0, 1), opacity: 1 },
        { transform: at(x0, y0 - 10, 0.25), opacity: 1, offset: 0.25 },
        { transform: at(x1, y1, 0.25), opacity: 0.9 },
      ],
      { duration: 1300, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
    );
    anim.onfinish = onDone;
    return () => anim.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per launch
  }, []);
  return (
    <div className="sky-launch" ref={ref} aria-hidden="true">
      <span className="sky-launch-text">{text}</span>
      <span className="sky-launch-spark" />
    </div>
  );
};

const MyStars = ({ onClose }) => {
  const { data = [], isPending } = useMyStars();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="sky-compose-wrap">
      <button type="button" className="sky-compose-dim" aria-label="Close" onClick={onClose} />
      <section
        className="sky-compose sky-mine"
        role="dialog"
        aria-modal="true"
        aria-label="Your stars"
      >
        <div className="sky-mine-head">
          <p className="sky-compose-head">Your stars</p>
          <button type="button" className="sky-link" onClick={onClose} autoFocus>
            Done
          </button>
        </div>
        {isPending ? null : !data.length ? (
          <p className="sky-note">You haven’t sent any yet.</p>
        ) : (
          <ul>
            {data.map((s) => (
              <li key={s.id} className={s.flying ? '' : 'is-out'}>
                <strong>{s.title}</strong>
                <span>
                  {caughtBy(s.catches)} ·{' '}
                  {s.hidden ? 'taken down after reports' : burnsOut(s.expiresAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

const Sky = () => {
  const navigate = useNavigate();
  const { id: linkedId } = useParams();
  const controls = useMapControls();
  const sky = useSky();
  const mine = useMyStars();
  const caught = useCaughtStars();
  const collectionOpen = linkedId === 'constellation';
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const caughtRef = useRef(new Set());
  const catchBtnRef = useRef(null);
  const [shot, setShot] = useState(null);
  const [left, setLeft] = useState(0);
  const [composing, setComposing] = useState(false);
  const [showMine, setShowMine] = useState(false);
  const [launch, setLaunch] = useState(null);
  const [status, setStatus] = useState('');
  const [hint, setHint] = useState(false);
  const [reduced] = useState(reducedMotion);
  const layerRef = useRef(null);
  useEffect(() => {
    const visibility = () => {
      if (layerRef.current) layerRef.current.dataset.paused = String(document.hidden);
    };
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);

  // The camera: out to the whole Earth while the sky is open, back to where you were after.
  // Opened straight from a link, the map's controls may not exist yet: keep asking until they do.
  useEffect(() => {
    let raf = 0;
    let entered = null;
    const started = performance.now();
    const tryEnter = () => {
      const c = controls?.current;
      if (c?.enterSky) {
        c.enterSky();
        entered = c;
      } else if (performance.now() - started < 15000) raf = requestAnimationFrame(tryEnter);
    };
    tryEnter();
    document.documentElement.dataset.sky = 'on';
    return () => {
      cancelAnimationFrame(raf);
      entered?.leaveSky?.();
      delete document.documentElement.dataset.sky;
    };
  }, [controls]);

  const open = useCallback((s) => {
    if (!s) return;
    caughtRef.current.add(s.id);
    engineRef.current?.setTimeScale(0.12);
    setLeft(engineRef.current?.count() ?? 0);
    setHint(false);
    setShot(s);
  }, []);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const lowEnd = document.documentElement.dataset.lowend === 'true';
    const engine = createMeteors(canvasRef.current, {
      reduced,
      max: lowEnd ? 6 : 12,
      onTap: (s) => openRef.current(s),
    });
    engineRef.current = engine;
    return () => engine.destroy();
  }, [reduced]);

  useEffect(() => {
    if (!sky.data) return;
    const ids = sky.data.stars.map((s) => s.id).filter((id) => !caughtRef.current.has(id));
    engineRef.current?.setStars(ids);
    setLeft(ids.length);
  }, [sky.data]);

  // A shared link (/sky/:id) opens that star straight away, falling from the top right.
  useEffect(() => {
    if (!linkedId || !/^[a-f0-9]{24}$/.test(linkedId)) return;
    engineRef.current?.remove(linkedId);
    open({
      id: linkedId,
      x: window.innerWidth * 0.85,
      y: window.innerHeight * 0.1,
      dx: -0.8,
      dy: 0.6,
      color: colorFor(linkedId),
    });
  }, [linkedId, open]);

  // First visit: a quiet hint.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(HINT_KEY)) return undefined;
      window.localStorage.setItem(HINT_KEY, '1');
    } catch {
      return undefined;
    }
    setHint(true);
    const t = window.setTimeout(() => setHint(false), 6000);
    return () => window.clearTimeout(t);
  }, []);

  const closeShot = () => {
    setShot(null);
    engineRef.current?.setTimeScale(1);
    if (linkedId && !collectionOpen) navigate('/sky', { replace: true });
    // Every star in this sky caught: ask for the next ones (the server leaves out what you caught).
    if (!engineRef.current?.count()) sky.refetch();
    window.setTimeout(() => catchBtnRef.current?.focus({ preventScroll: true }), 0);
  };
  const catchOne = () => open(engineRef.current?.catchNearest());
  const another = () => {
    setShot(null);
    window.setTimeout(catchOne, 120);
  };
  const reply = () => {
    setShot(null);
    if (collectionOpen) navigate('/sky');
    engineRef.current?.setTimeScale(1);
    setComposing(true);
  };
  const close = useBackToGlobe();

  const launched = (star, rect) => {
    setComposing(false);
    setLaunch({ text: star.title, from: rect, key: star.id });
    mine.refetch();
  };

  const live = sky.data?.live ?? null;
  const empty = sky.data && live === 0;
  const allCaught = sky.data && live > 0 && left === 0 && !shot && !sky.isFetching;
  const mineCount = mine.data?.length || 0;

  return (
    <div ref={layerRef} className="sky-layer" aria-label="Shooting stars over Delhi">
      <div inert={Boolean(shot || composing || showMine || collectionOpen) || undefined}>
        <canvas ref={canvasRef} className="sky-canvas" aria-hidden="true" />
        <header className="sky-head">
          <div className="sky-who">
            <p className="sky-kicker">
              <span aria-hidden="true">ナガレボシ</span> shooting stars
            </p>
            <h1>
              Catch a <em>star</em>. See what it says.
            </h1>
            <p className="sky-sub">
              {live === null ? 'Looking up…' : skyCount(live)}
              {mineCount > 0 && (
                <>
                  {' · '}
                  <button
                    type="button"
                    className="sky-link is-inline"
                    onClick={() => setShowMine(true)}
                  >
                    your stars ({mineCount})
                  </button>
                </>
              )}
            </p>
          </div>
          <button type="button" className="sky-close" aria-label="Close the sky" onClick={close}>
            <X size={20} />
          </button>
        </header>

        <p className={`sky-hint${hint ? ' is-on' : ''}`} aria-hidden={!hint}>
          Tap a star to catch it
        </p>

        {(empty || allCaught || sky.isError) && !shot && (
          <div className="sky-empty" role="status">
            {sky.isError ? (
              <>
                <p className="sky-empty-title">Couldn’t reach the sky.</p>
                <button type="button" className="sky-btn" onClick={() => sky.refetch()}>
                  Try again
                </button>
              </>
            ) : empty ? (
              <>
                <p className="sky-empty-title">Clear skies tonight.</p>
                <p className="sky-note">Be the first star over Delhi.</p>
              </>
            ) : (
              <>
                <p className="sky-empty-title">You’ve caught every star tonight.</p>
                <p className="sky-note">New ones fall all the time. Shoot one of your own?</p>
              </>
            )}
          </div>
        )}

        <p className="sky-status" role="status">
          {status}
        </p>

        <div className="sky-dock">
          <button
            type="button"
            ref={catchBtnRef}
            className="sky-btn is-primary is-big"
            onClick={catchOne}
            disabled={!left || Boolean(shot)}
          >
            <Sparkle size={18} aria-hidden="true" /> Catch one
          </button>
          <button type="button" className="sky-btn is-big" onClick={() => setComposing(true)}>
            <Send size={18} aria-hidden="true" /> Shoot a star
          </button>
          <button type="button" className="sky-btn" onClick={() => navigate('/sky/constellation')}>
            <Orbit size={18} aria-hidden="true" /> Your constellation{' '}
            {caught.data && <span className="sky-dock-count">{caught.data.length}</span>}
          </button>
        </div>
      </div>
      {collectionOpen && !shot && (
        <Constellation
          stars={caught.data || []}
          loading={caught.isPending}
          error={caught.isError}
          onRetry={() => caught.refetch()}
          onClose={() => navigate('/sky')}
          onOpen={(saved) =>
            open({
              id: saved.id,
              saved,
              x: window.innerWidth / 2,
              y: window.innerHeight / 2,
              dx: 0,
              dy: 0,
              color: colorFor(saved.id),
            })
          }
        />
      )}
      {shot && (
        <Reveal
          key={shot.id}
          shot={shot}
          onClose={closeShot}
          onAnother={another}
          onReply={reply}
          canCatchMore={left > 0}
        />
      )}
      {composing && <Composer onClose={() => setComposing(false)} onLaunched={launched} />}
      {showMine && <MyStars onClose={() => setShowMine(false)} />}
      {launch && (
        <Launch
          key={launch.key}
          from={launch.from}
          text={launch.text}
          onDone={() => {
            setLaunch(null);
            setStatus('Your star is crossing Delhi’s sky.');
            window.setTimeout(() => setStatus(''), 6000);
          }}
        />
      )}
    </div>
  );
};

export default Sky;
