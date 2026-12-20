import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import PanelHead from '../../components/layout/PanelHead';
import ItemPicker from '../../components/shades/ItemPicker';
import AreaPicker from '../../components/places/AreaPicker';
import VOICE from '../../theme/voice';
import { setFirefliesOn } from '../../redux/slices/uiSlice';
import { firefliesApi, useFireflyAction, useMyFireflies } from '../../api/fireflies';
import { KINDS, ago, kindLabel, releaseBody } from './fireflyLogic';
import './fireflies.css';

// Fireflies (Phase 41, spec §7.6): the switch, releasing one, and what yours have been up to.
// Anyone can release one. Signed-in people pick from the catalogue (covers, Add to my shade);
// visitors type what it is (catalogue search needs an account).

const NOTE_MAX = 100;
const NICK_MAX = 24;
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const errorText = (err) => {
  const status = err?.response?.status;
  if (status === 429) return 'That’s 5 fireflies today. More tomorrow.';
  return err?.response?.data?.message || 'Couldn’t release it. Try again.';
};

const Switch = () => {
  const dispatch = useDispatch();
  const on = useSelector((s) => s.ui.firefliesOn !== false);
  return (
    <label className="ff-switch">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => dispatch(setFirefliesOn(e.target.checked))}
      />
      <span className="ff-switch-track" aria-hidden="true" />
      <span>
        <strong>Fireflies on the map</strong>
        <small>{on ? 'Drifting over People and Events' : 'Hidden on this device'}</small>
      </span>
    </label>
  );
};

/** The glowing jar: flick up (or tap the button) to let it go. */
const Jar = ({ ready, busy, flying, onRelease }) => {
  const start = useRef(null);
  return (
    <div className="ff-jar-wrap">
      <div
        className={`ff-jar ${flying ? 'is-flying' : ''} ${ready ? 'is-ready' : ''}`}
        onPointerDown={(e) => {
          start.current = e.clientY;
        }}
        onPointerUp={(e) => {
          if (start.current != null && start.current - e.clientY > 50 && ready && !busy)
            onRelease();
          start.current = null;
        }}
        aria-hidden="true"
      >
        <span className="ff-jar-glass" />
        <span className="ff-jar-fly" />
      </div>
      <button
        type="button"
        className="btn-primary ff-release"
        disabled={!ready || busy}
        onClick={onRelease}
      >
        {busy ? 'Letting it go…' : 'Let it go'}
      </button>
      <p className="ff-hint">{ready ? 'Or flick the jar up.' : 'Pick what it carries first.'}</p>
    </div>
  );
};

const Release = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [kind, setKind] = useState('song');
  const [pick, setPick] = useState(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [sign, setSign] = useState('anon');
  const [nickname, setNickname] = useState('');
  const [area, setArea] = useState(null);
  const [flying, setFlying] = useState(false);
  const release = useFireflyAction((body) => firefliesApi.release(body));

  const title = pick?.title || text.trim();
  const ready =
    Boolean(title) && note.length <= NOTE_MAX && (sign !== 'nickname' || nickname.trim());

  const go = async () => {
    try {
      const card = await release.mutateAsync(
        releaseBody({ kind, pick, text, note, sign, nickname, areaKey: area?.key || '' }),
      );
      setFlying(true);
      window.setTimeout(
        () => {
          toast.success(
            `Your firefly is out${card.originLabel ? ` over ${card.originLabel}` : ''}. Watch the sky.`,
          );
          navigate('/');
        },
        reducedMotion() ? 0 : 900,
      );
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  return (
    <section className="ff-section" aria-labelledby="ff-release-title">
      <h2 id="ff-release-title" className="ff-h">
        Release a firefly
      </h2>
      <div className="ff-kinds" role="radiogroup" aria-label="What it carries">
        {KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            role="radio"
            aria-checked={kind === k.kind}
            className="ff-chip"
            onClick={() => {
              setKind(k.kind);
              setPick(null);
            }}
          >
            {k.label}
          </button>
        ))}
      </div>

      {pick ? (
        <div className="ff-picked">
          {pick.thumbUrl ? <img src={pick.thumbUrl} alt="" width={44} height={44} /> : null}
          <span>
            <strong>{pick.title}</strong>
            {pick.subtitle ? <small>{pick.subtitle}</small> : null}
          </span>
          <button type="button" className="btn-secondary" onClick={() => setPick(null)}>
            Change
          </button>
        </div>
      ) : isAuthenticated ? (
        <ItemPicker
          key={kind}
          list={{ id: kind, kind, label: kindLabel(kind) }}
          onPick={(item) => {
            if (item.provider === 'text') {
              setText(item.title);
              setPick(null);
            } else setPick(item);
          }}
        />
      ) : (
        <label className="ff-field">
          <span>{kindLabel(kind)}</span>
          <input
            value={text}
            maxLength={120}
            placeholder={
              kind === 'song'
                ? 'e.g. Kho Gaye Hum Kahan'
                : `Name the ${kindLabel(kind).toLowerCase()}`
            }
            onChange={(e) => setText(e.target.value)}
          />
          <small>
            <Link to={`/login?next=${encodeURIComponent('/fireflies')}`}>Sign in</Link> to pick it
            with its cover.
          </small>
        </label>
      )}
      {!pick && isAuthenticated && text && (
        <p className="ff-hint">
          Typed: <strong>{text}</strong>
        </p>
      )}

      <label className="ff-field">
        <span>
          A line with it <small>({NOTE_MAX - note.length} left)</small>
        </span>
        <textarea
          rows={2}
          maxLength={NOTE_MAX}
          value={note}
          placeholder="why this, why now"
          onChange={(e) => setNote(e.target.value)}
        />
      </label>

      <fieldset className="ff-field">
        <legend>Signed</legend>
        <div className="ff-kinds">
          {[
            ['anon', 'Anonymous'],
            ...(isAuthenticated ? [['user', 'My username']] : []),
            ['nickname', 'A nickname'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="ff-chip"
              aria-pressed={sign === id}
              onClick={() => setSign(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {sign === 'nickname' && (
          <input
            aria-label="Nickname"
            maxLength={NICK_MAX}
            value={nickname}
            placeholder="shown as you type it, without @"
            onChange={(e) => setNickname(e.target.value.replace(/^@+/, ''))}
          />
        )}
      </fieldset>

      <div className="ff-field">
        <AreaPicker
          value={area}
          onChange={setArea}
          label="Release it from (optional)"
          placeholder="Anywhere in NCR if empty"
        />
      </div>

      <Jar ready={ready} busy={release.isPending} flying={flying} onRelease={go} />
      <p className="ff-fine">
        It drifts across Delhi NCR for 7 days. Anyone can catch it. No phone numbers or emails;
        slurs get it refused.
      </p>
    </section>
  );
};

const Mine = () => {
  const { data = [], isPending } = useMyFireflies();
  if (isPending || !data.length) return null;
  return (
    <section className="ff-section" aria-labelledby="ff-mine-title">
      <h2 id="ff-mine-title" className="ff-h">
        Your fireflies
      </h2>
      <ul className="ff-mine">
        {data.map((f) => (
          <li key={f.id}>
            {f.flying ? (
              <Link to={`/f/${f.id}`}>
                <strong>{f.title}</strong>
              </Link>
            ) : (
              <strong>{f.title}</strong>
            )}
            <small>
              {kindLabel(f.kind)} · {ago(f.createdAt)} ·{' '}
              {f.catches
                ? `caught ${f.catches} time${f.catches === 1 ? '' : 's'}`
                : 'not caught yet'}{' '}
              · {f.km} km
              {f.hidden ? ' · hidden after reports' : f.flying ? '' : ' · landed'}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Fireflies = () => (
  <div className="panel-page ff-page space-y-4 pt-2">
    <PanelHead
      kana={VOICE.fireflies.kana}
      kicker={VOICE.fireflies.kicker}
      title={VOICE.fireflies.title}
      accent={VOICE.fireflies.accent}
      sub="Send a song, film or book drifting over Delhi. Whoever catches it gets your postcard."
      accentColor="#d9ff6b"
    />
    <Switch />
    <Release />
    <Mine />
  </div>
);

export default Fireflies;
