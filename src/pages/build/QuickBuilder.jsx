import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Disc3,
  Film,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import { authApi, useStartSession } from '../../api/auth';
import { shadesApi, useSaveShade } from '../../api/shades';
import { usersApi } from '../../api/users';
import { searchItunes } from '../../api/itunes';
import { audioPlayer, playTapeSlap, playTick, resolvePreview } from '../../audio/player';
import Room3D from '../room/scene/Room3D';
import { ROOM_SKIN_LIST } from '../room/scene/roomSkins';
import {
  STARTER_DECKS,
  buildPreviewProfile,
  mergeIntoShades,
  readSavedCrate,
  toShadePayloads,
  toggleCratePick,
  writeSavedCrate,
} from './starterCrate';
import './quickBuilder.css';

const TABS = [
  { id: 'music', label: 'Vinyl Crate', icon: Disc3, kind: 'song' },
  { id: 'film', label: 'Film Posters', icon: Film, kind: 'film' },
  { id: 'books', label: 'Paperbacks', icon: BookOpen, kind: 'book' },
];

const AVATAR_POOL = ['av01', 'av03', 'av05', 'av08', 'av11', 'av14', 'av17', 'av21'];

/**
 * Phase 50: 15-Second "Crate-Digging" Visual 3D Room Builder (/build).
 * Zero login wall upfront: tap 3–5 covers across Music / Film / Books (hearing audio hooks on
 * records), step straight inside your generated 3D Room with pop-culture skins, and claim your
 * `@username` IG-bio link in one step.
 */
const QuickBuilder = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const startSession = useStartSession();
  const saveShade = useSaveShade();

  const [tab, setTab] = useState('music');
  const [picks, setPicks] = useState(() => readSavedCrate());
  const [thumbs, setThumbs] = useState({});
  const [customTitle, setCustomTitle] = useState('');
  const [stage, setStage] = useState('crate'); // 'crate' | 'preview'
  const [skin, setSkin] = useState('chungking');
  const [claimOpen, setClaimOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [avatarIdx, setAvatarIdx] = useState(1);
  const [ageOk, setAgeOk] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    writeSavedCrate(picks);
  }, [picks]);

  // The previews belong to this page.
  useEffect(() => () => audioPlayer.stop(), []);

  // Quietly hydrate real album covers on the Vinyl tab via Apple's public storefront.
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      for (const item of STARTER_DECKS.music.slice(0, 6)) {
        if (cancelled || thumbs[item.id]) continue;
        const hit = await resolvePreview(item);
        if (!cancelled && hit?.thumbUrl) {
          setThumbs((prev) => ({ ...prev, [item.id]: hit.thumbUrl }));
        }
      }
    };
    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, []);

  const enrichPickInBackground = async (item) => {
    try {
      if (item.kind === 'song') {
        const hits = await searchItunes(
          'song',
          `${item.title} ${item.subtitle.split('·')[0]}`,
        ).catch(() => []);
        if (hits[0]) {
          setPicks((cur) =>
            cur.map((p) =>
              p.id === item.id
                ? {
                    ...p,
                    provider: hits[0].provider,
                    providerId: hits[0].providerId,
                    thumbUrl: p.thumbUrl || hits[0].thumbUrl,
                  }
                : p,
            ),
          );
          return;
        }
      }
      const serverHits = await shadesApi.search({ kind: item.kind, q: item.title }).catch(() => []);
      const match = serverHits.find((h) => h.provider && h.provider !== 'text');
      if (match) {
        setPicks((cur) =>
          cur.map((p) =>
            p.id === item.id
              ? {
                  ...p,
                  provider: match.provider,
                  providerId: match.providerId,
                  thumbUrl: p.thumbUrl || match.thumbUrl,
                }
              : p,
          ),
        );
      }
    } catch {
      /* text fallback always works */
    }
  };

  const onTapCard = (raw) => {
    const withThumb = thumbs[raw.id] ? { ...raw, thumbUrl: thumbs[raw.id] } : raw;
    const res = toggleCratePick(picks, withThumb);
    if (res.status === 'shade_full') {
      toast(`Max 5 ${res.shade} picks in your starter crate`);
      return;
    }
    playTapeSlap();
    setPicks(res.picks);
    if (res.status === 'added') {
      const added = res.picks[res.picks.length - 1];
      enrichPickInBackground(added);
      if (raw.kind === 'song') {
        audioPlayer.play(withThumb);
      }
    }
  };

  const addCustom = (e) => {
    e.preventDefault();
    const t = customTitle.trim();
    if (!t) return;
    const activeTab = TABS.find((x) => x.id === tab) || TABS[0];
    onTapCard({
      id: `custom:${activeTab.id}:${t.toLowerCase()}`,
      shade: activeTab.id,
      list: activeTab.id === 'music' ? 'songs' : activeTab.id === 'film' ? 'films' : 'books',
      kind: activeTab.kind,
      title: t,
      subtitle: 'Your pick',
      accent: '#ff4f96',
      bg: '#1c1226',
      tag: 'CUSTOM',
    });
    setCustomTitle('');
  };

  const previewProfile = useMemo(
    () =>
      buildPreviewProfile(picks, {
        username: user?.username || username.trim() || 'your_room',
        avatarId: user?.avatarId || AVATAR_POOL[avatarIdx % AVATAR_POOL.length],
        roomSkin: skin,
      }),
    [picks, user, username, avatarIdx, skin],
  );

  const persistRoom = async (e) => {
    e?.preventDefault?.();
    if (!picks.length) return;
    setSaving(true);
    try {
      let activeHandle = user?.username;
      if (!isAuthenticated) {
        const cleanHandle = username.trim().toLowerCase();
        const check = await usersApi.usernameAvailable(cleanHandle);
        if (!check.available) {
          toast.error(check.reason || 'Pick another handle');
          setSaving(false);
          return;
        }
        const session = await authApi.guest({
          username: check.username,
          avatarId: AVATAR_POOL[avatarIdx % AVATAR_POOL.length],
          ageConfirmed: ageOk,
        });
        startSession(session);
        activeHandle = session.user.username;
      }

      await usersApi.updateMe({ roomSkin: skin }).catch(() => {});
      // Saving a shade replaces it: start from what's already there.
      const mine = isAuthenticated ? await shadesApi.mine() : [];
      const payloads = mergeIntoShades(toShadePayloads(picks), mine);
      for (const payload of payloads) {
        try {
          await saveShade.mutateAsync(payload);
        } catch {
          // Fallback to text entries if any external provider id timed out
          const safeLists = Object.fromEntries(
            Object.entries(payload.lists).map(([listId, entries]) => [
              listId,
              entries.map((en) => {
                const pick =
                  !en.text && picks.find((p) => String(p.providerId) === String(en.providerId));
                return pick ? { text: pick.title } : en;
              }),
            ]),
          );
          await saveShade.mutateAsync({ shadeId: payload.shadeId, lists: safeLists });
        }
      }

      const has = (list) => list.reduce((n, p) => n + Object.values(p.lists).flat().length, 0);
      const before = mine
        .filter((s) => payloads.some((p) => p.shadeId === s.shade))
        .map((s) => ({ lists: s.lists }));
      if (mine.length && has(payloads) < has(before) + picks.length)
        toast('Some lists were full or already had it, so those stayed as they were.');

      writeSavedCrate([]);
      const link = `${window.location.origin}/u/${activeHandle}`;
      try {
        await navigator.clipboard?.writeText(link);
        toast.success(`Room live! Copied ${link} for your IG bio`);
      } catch {
        toast.success('Your 3D room is live!');
      }
      navigate('/room', { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t save your room. Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (stage === 'preview') {
    return (
      <div
        className="qb-preview-layer"
        role="dialog"
        aria-modal="true"
        aria-label="Your 3D Room Preview"
      >
        <Room3D
          profile={previewProfile}
          editable={false}
          previewMode
          skinOverride={skin}
          onSkinChange={setSkin}
          onLeave={() => setStage('crate')}
          onClose={() => setStage('crate')}
          aboutLabel="Previewing your room"
        />

        <div className="qb-preview-dock">
          <button type="button" className="qb-back-btn" onClick={() => setStage('crate')}>
            <ArrowLeft size={16} aria-hidden="true" /> Edit picks ({picks.length})
          </button>
          {isAuthenticated ? (
            <button type="button" className="qb-claim-btn" disabled={saving} onClick={persistRoom}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />}
              {saving ? 'Building room…' : 'Save room & copy IG-bio link'}
            </button>
          ) : (
            <button type="button" className="qb-claim-btn" onClick={() => setClaimOpen(true)}>
              <Sparkles size={16} aria-hidden="true" /> Claim @handle & IG-bio link
            </button>
          )}
        </div>

        {claimOpen && !isAuthenticated && (
          <div className="qb-claim-backdrop" onClick={() => setClaimOpen(false)}>
            <form
              className="qb-claim-box"
              onClick={(e) => e.stopPropagation()}
              onSubmit={persistRoom}
            >
              <div className="qb-claim-top">
                <span className="qb-kicker">1-STEP ROOM CLAIM · NO EMAIL NEEDED</span>
                <button type="button" aria-label="Close" onClick={() => setClaimOpen(false)}>
                  <X size={18} />
                </button>
              </div>
              <h2>Name your room door</h2>
              <p>Gets you a shareable `/u/handle` 3D room link with music & corkboard notes.</p>

              <div className="qb-handle-row">
                <span className="qb-handle-prefix">shades/u/</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[a-zA-Z0-9_.]+"
                  placeholder="kabir.noir"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                  autoFocus
                />
                <button
                  type="button"
                  className="qb-avatar-cycle"
                  title="Shuffle preset avatar"
                  onClick={() => {
                    playTick();
                    setAvatarIdx((i) => i + 1);
                  }}
                >
                  🎲 Avatar #{(avatarIdx % AVATAR_POOL.length) + 1}
                </button>
              </div>

              <label className="qb-age-row">
                <input
                  type="checkbox"
                  checked={ageOk}
                  onChange={(e) => setAgeOk(e.target.checked)}
                  required
                />
                <span>I’m 18+ (guest room stays on this browser; link Google anytime)</span>
              </label>

              <button
                type="submit"
                className="qb-claim-submit"
                disabled={saving || username.trim().length < 3 || !ageOk}
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                {saving ? 'Minting your 3D room…' : 'Mint room & copy IG-bio link'}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  const deck = STARTER_DECKS[tab] || [];
  const pickedIds = new Set(picks.map((p) => p.id));

  return (
    <div
      className="qb-layer"
      role="dialog"
      aria-modal="true"
      aria-label="15-Second 3D Room Builder"
    >
      <div className="qb-shell">
        <header className="qb-head">
          <div>
            <p className="qb-kicker">CRATE DIGGER · ZERO LOGIN</p>
            <h1>Build your 3D room in 15 seconds</h1>
            <p className="qb-sub">
              Slap 3+ records, cult posters or books into your crate — then walk straight inside.
            </p>
          </div>
          <button
            type="button"
            className="qb-close"
            aria-label="Close builder"
            onClick={() => {
              audioPlayer.stop();
              navigate('/');
            }}
          >
            <X size={20} />
          </button>
        </header>

        <div className="qb-skins-bar" role="radiogroup" aria-label="Room pop-culture skin">
          {ROOM_SKIN_LIST.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={skin === s.id}
              className={`qb-skin-chip${skin === s.id ? ' is-on' : ''}`}
              onClick={() => {
                playTick();
                setSkin(s.id);
              }}
            >
              <i style={{ background: s.swatch }} />
              {s.label}
            </button>
          ))}
        </div>

        <div className="qb-tabs" role="tablist" aria-label="Starter crates">
          {TABS.map((t) => {
            const Icon = t.icon;
            const count = picks.filter((p) => p.shade === t.id).length;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`qb-tab${tab === t.id ? ' is-on' : ''}`}
                onClick={() => {
                  playTick();
                  setTab(t.id);
                }}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{t.label}</span>
                {count > 0 && <b>{count}</b>}
              </button>
            );
          })}
        </div>

        <div className="qb-grid">
          {deck.map((item) => {
            const on =
              pickedIds.has(item.id) ||
              picks.some(
                (p) => p.shade === item.shade && p.title.toLowerCase() === item.title.toLowerCase(),
              );
            const art = thumbs[item.id] || item.thumbUrl;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                className={`qb-card is-${item.shade}${on ? ' is-picked' : ''}`}
                style={{ '--qb-accent': item.accent, '--qb-bg': item.bg }}
                onClick={() => onTapCard(item)}
              >
                <div className="qb-card-art">
                  {art ? (
                    <img
                      src={art}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="qb-card-typo">
                      <span>{item.tag}</span>
                      <strong>{item.title}</strong>
                    </div>
                  )}
                  <span className="qb-card-badge">
                    {on ? (
                      <Check size={14} />
                    ) : item.kind === 'song' ? (
                      <Volume2 size={13} />
                    ) : (
                      <Plus size={14} />
                    )}
                  </span>
                </div>
                <div className="qb-card-meta">
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </div>
              </button>
            );
          })}
        </div>

        <form className="qb-custom" onSubmit={addCustom}>
          <input
            type="text"
            maxLength={80}
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder={`+ Type any other ${tab === 'music' ? 'song' : tab === 'film' ? 'film' : 'book'}…`}
            aria-label="Add custom favourite"
          />
          <button type="submit" disabled={!customTitle.trim()}>
            Slap in
          </button>
        </form>

        <footer className="qb-foot">
          <div className="qb-crate-Tray">
            <span className="qb-count">
              <strong>{picks.length}</strong> picked{' '}
              {picks.length < 3 ? `(need ${3 - picks.length} more)` : '· ready!'}
            </span>
          </div>
          <button
            type="button"
            className="qb-enter-btn"
            disabled={picks.length < 1}
            onClick={() => {
              playTick();
              setStage('preview');
            }}
          >
            <Play size={16} aria-hidden="true" />
            {picks.length < 3 ? `Preview with ${picks.length || 0}` : 'Walk into my 3D Room →'}
          </button>
        </footer>
      </div>
    </div>
  );
};

export default QuickBuilder;
