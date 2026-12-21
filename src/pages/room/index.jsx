import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowLeft,
  BookOpen,
  Flag,
  LogOut,
  Moon,
  Plus,
  Share2,
  Shield,
  ShieldOff,
  Sun,
  X,
} from 'lucide-react';
import { usePublicProfile } from '../../api/users';
import { useMe } from '../../api/users';
import { useLogout } from '../../api/auth';
import { useFeatureFlag } from '../../api/config';
import { useBlock, useReport } from '../../api/moderation';
import track, { EVENTS } from '../../analytics/track';
import Avatar from '../../components/data-display/Avatar';
import SocialsList from '../../components/data-display/SocialsList';
import MatchBlock from '../../components/profile/MatchBlock';
import FistBumpButton from '../../components/profile/FistBumpButton';
import ProfileEvents from '../../components/events/ProfileEvents';
import ShareCardDialog from '../../components/share/ShareCardDialog';
import InterlinkedInviteButton from '../../components/share/InterlinkedInviteButton';
import SaveDotWithGoogle from '../../components/account/SaveDotWithGoogle';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import useTimeTheme from '../../theme/useTimeTheme';
import { THEME_DIAL } from '../../theme/copy';
import Settings from '../me/Settings';
import Connections from '../connections/index';
import SavedEvents from '../events/Saved';
import RoomScene from './scene/RoomScene';
import { tabFrom } from './roomLogic';
import '../me/me.css';
import './room.css';

// Room (Phase 42, spec §8): a person's whole page, full screen over the map (the one map stays
// loaded behind it). /room is yours: Room · Plans · People · Settings. /u/:username is someone
// else's room: Room · Plans, with the match, fist bump and socials as before. The server decides
// what a viewer may see (canViewFull, socials); this page draws whatever comes back.

const Header = ({ profile, onClose }) => {
  const { theme, setMode } = useTimeTheme();
  return (
    <header className="room-head">
      <Avatar avatarId={profile.avatarId} username={profile.username} size="xl" />
      <div className="room-who">
        <p className="room-kicker">
          <span className="room-kana" aria-hidden="true">
            ルーム
          </span>{' '}
          {profile.isSelf ? 'your room' : 'their room'}
        </p>
        <h1>@{profile.username}</h1>
        <p className="room-sub">
          {[profile.pronouns, profile.localityName].filter(Boolean).join(' · ')}
        </p>
        <div className="room-badges">
          {profile.foundingNumber && (
            <span className="profile-badge profile-badge--founding">
              Founding dot #{profile.foundingNumber}
            </span>
          )}
          {profile.isGuest && <span className="profile-badge">Guest dot</span>}
        </div>
      </div>
      <button
        type="button"
        className="room-light"
        aria-label={theme === 'day' ? 'Switch to Night' : 'Switch to Day'}
        onClick={() => setMode(theme === 'day' ? 'night' : 'day')}
      >
        {theme === 'day' ? <Moon size={18} /> : <Sun size={18} />}
      </button>
      <button type="button" className="room-close" aria-label="Close room" onClick={onClose}>
        <X size={20} />
      </button>
    </header>
  );
};

/** Your room: sharing, the walls, and the guest nudges. */
const MyRoom = ({ profile, me }) => {
  const [sharing, setSharing] = useState(false);
  const isGuest = me?.role === 'guest';
  const shades = profile.unlockedShades || (profile.shades || []).map((s) => s.shade);
  return (
    <div className="space-y-5">
      {isGuest && me?.bumpAttemptCount > 0 && (
        <p className="guest-bump-nudge" role="status">
          {me.bumpAttemptCount} {me.bumpAttemptCount === 1 ? 'person' : 'people'} wanted to
          fist-bump you. Save your dot with Google to receive them.
        </p>
      )}
      {!me?.location?.localityName && (
        <p className="room-note">
          No area yet, so your dot isn’t on the globe. <Link to="/room/settings">Add one</Link>
        </p>
      )}
      {shades.length > 0 && (
        <div className="room-actions">
          <button type="button" className="btn-primary" onClick={() => setSharing(true)}>
            <Share2 size={16} aria-hidden="true" /> Share my card
          </button>
          <InterlinkedInviteButton username={profile.username} />
          <ShareCardDialog
            open={sharing}
            onClose={() => setSharing(false)}
            username={profile.username}
            shades={shades}
          />
        </div>
      )}
      {isGuest && <SaveDotWithGoogle guestUsername={profile.username} />}
    </div>
  );
};

/** Someone else's room: the match, the bump, socials, the walls, block and report. */
const TheirRoom = ({ profile, onBlocked }) => {
  const viewer = useSelector((s) => s.auth.user);
  const location = useLocation();
  const block = useBlock();
  const report = useReport();
  const [confirmBlock, setConfirmBlock] = useState(false);
  const gated = !profile.canViewFull;
  useEffect(() => {
    if (gated) track(EVENTS.GATE_SHOWN, { reason: viewer ? 'shade' : 'account' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per gated room
  }, [gated, profile.username]);

  const handleReport = async () => {
    const reason = window.prompt('What’s wrong with this profile? (3+ characters)');
    if (!reason || reason.trim().length < 3) return;
    await report
      .mutateAsync({ targetType: 'user', targetId: profile._id, reason: reason.trim() })
      .catch(() => {});
  };

  return (
    <div className="space-y-5">
      {profile.canViewFull && <MatchBlock userId={profile._id} />}
      <FistBumpButton profile={profile} />
      {profile.socials && Object.values(profile.socials).some(Boolean) && (
        <section className="card-soft-sm space-y-2">
          <p className="text-xs uppercase tracking-wider text-slate-400">Socials</p>
          <SocialsList socials={profile.socials} />
        </section>
      )}
      {gated && (
        <section className="profile-gate space-y-3">
          <p className="text-sm text-slate-500">
            You’re seeing @{profile.username}’s top picks. Fill any shade to walk into the whole
            room and see what you share.
          </p>
          <Link
            className="person-preview-cta"
            to={{ pathname: viewer ? '/onboarding' : '/login', search: location.search }}
          >
            Fill a shade
          </Link>
        </section>
      )}
      {/* Blocking and reporting need an account (the server checks it too). */}
      {viewer && (
        <div className="room-actions">
          <button type="button" className="btn-secondary" onClick={() => setConfirmBlock(true)}>
            <ShieldOff size={16} aria-hidden="true" /> Block
          </button>
          <button type="button" className="btn-secondary" onClick={handleReport}>
            <Flag size={16} aria-hidden="true" /> Report
          </button>
        </div>
      )}
      <ConfirmDialog
        open={confirmBlock}
        destructive
        title={`Block @${profile.username}`}
        description="You won’t see each other anywhere on Shades, and any fist bumps or connection between you end."
        confirmLabel="Block"
        onConfirm={async () => {
          await block.mutateAsync(profile._id).catch(() => {});
          setConfirmBlock(false);
          onBlocked();
        }}
        onCancel={() => setConfirmBlock(false)}
        loading={block.isPending}
      />
    </div>
  );
};

/** Settings tab: the quick account things (they lived on the account page), then all settings. */
const SettingsTab = ({ me }) => {
  const submissionsOn = useFeatureFlag('eventSubmissions');
  const logout = useLogout();
  const navigate = useNavigate();
  const { mode: lighting, setMode: setLighting } = useTimeTheme();
  return (
    <div className="space-y-6">
      <nav className="room-quick" aria-label="Account">
        <div className="me-lighting" role="group" aria-label="Lighting">
          {THEME_DIAL.map(({ mode, emoji, label }) => (
            <button
              key={mode}
              type="button"
              aria-pressed={lighting === mode}
              aria-label={label}
              title={label}
              onClick={() => setLighting(mode)}
            >
              <span aria-hidden="true">{emoji}</span> {mode === 'day' ? 'Day' : 'Night'}
            </button>
          ))}
        </div>
        {submissionsOn && (
          <Link
            to="/events/submit?mode=events"
            className="pill inline-flex items-center gap-1.5 py-2"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add an event
          </Link>
        )}
        {me?.role === 'admin' && (
          <a href="/admin" className="pill inline-flex items-center gap-1.5 py-2">
            <Shield className="w-3.5 h-3.5" aria-hidden="true" /> Admin
          </a>
        )}
        <button
          type="button"
          className="pill inline-flex items-center gap-1.5 py-2"
          onClick={async () => {
            await logout.mutateAsync().catch(() => {});
            navigate('/', { replace: true });
          }}
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" /> Sign out
        </button>
      </nav>
      <p className="text-xs text-slate-400">{me?.role === 'guest' ? 'Guest dot' : me?.email}</p>
      <Settings embedded />
    </div>
  );
};

const Room = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const authUser = useSelector((s) => s.auth.user);
  const ownRoute = location.pathname === '/room' || location.pathname.startsWith('/room/');
  const username = ownRoute ? authUser?.username : params.username;
  const { data: profile, isLoading, isError, refetch } = usePublicProfile(username);
  const { data: me } = useMe({ enabled: Boolean(ownRoute && authUser) });
  const opened = useRef(false);
  const entered = useRef(window.history.state?.idx || 0);
  const surfaceHeading = useRef(null);
  const segment = (params['*'] || '').split('/')[0];
  const { theme } = useTimeTheme();
  useEffect(() => {
    if (segment) surfaceHeading.current?.focus({ preventScroll: true });
  }, [segment, profile]);

  // Back to the globe, never back into a tab of the same room.
  const leave = () => navigate({ pathname: '/', search: '' });
  const close = () =>
    entered.current > 0 ? navigate(entered.current - (window.history.state?.idx || 0)) : leave();

  useEffect(() => {
    if (!profile || profile.isSelf || opened.current) return;
    opened.current = true;
    track(EVENTS.PROFILE_OPENED, { from: location.key === 'default' ? 'link' : 'map' });
  }, [profile, location.key]);

  // Your own /u/:username is your room.
  if (!ownRoute && profile?.isSelf) {
    return <Navigate to={segment ? `/room/${segment}` : '/room'} replace />;
  }

  const isSelf = Boolean(profile?.isSelf);
  const tab = tabFrom(segment, isSelf);
  const base = isSelf ? '/room' : `/u/${username}`;

  return (
    <div
      className="room-layer"
      data-lit={theme}
      role="dialog"
      aria-modal="true"
      aria-label={username ? `@${username}’s room` : 'Room'}
      onKeyDown={(e) => {
        if (e.key !== 'Tab' || e.target.closest('[role="dialog"]') !== e.currentTarget) return;
        const focusable = [
          ...e.currentTarget.querySelectorAll(
            'a[href],button:not(:disabled),summary,input,select,textarea',
          ),
        ].filter((el) => {
          const r = el.getBoundingClientRect();
          return (
            el.tabIndex >= 0 &&
            !el.closest('[inert]') &&
            r.width &&
            r.height &&
            r.right > 0 &&
            r.left < window.innerWidth &&
            r.bottom > 0 &&
            r.top < window.innerHeight
          );
        });
        if (e.shiftKey && document.activeElement === focusable[0]) {
          e.preventDefault();
          focusable.at(-1)?.focus();
        } else if (!e.shiftKey && document.activeElement === focusable.at(-1)) {
          e.preventDefault();
          focusable[0]?.focus();
        }
      }}
    >
      <div className="room-page">
        {isLoading ? (
          <PanelSkeleton label="Opening the room" />
        ) : isError || !profile ? (
          <div className="room-error">
            <ErrorState onRetry={refetch} title="Couldn’t find that room" />
            <button type="button" className="btn-secondary" onClick={leave}>
              Back to the globe
            </button>
          </div>
        ) : (
          <>
            <Header profile={profile} onClose={close} />
            <main className="room-body">
              <RoomScene profile={profile} editable={isSelf} onLeave={leave} section={tab} />
              {tab === '' && (
                <details className="room-welcome" open={!isSelf || undefined}>
                  <summary>
                    <BookOpen size={17} aria-hidden="true" />{' '}
                    {isSelf ? 'Make yourself at home' : `Meet @${profile.username}`}
                  </summary>
                  <div className="room-welcome-content">
                    {isSelf ? (
                      <MyRoom profile={profile} me={me} />
                    ) : (
                      <TheirRoom profile={profile} onBlocked={leave} />
                    )}
                  </div>
                </details>
              )}
              {tab !== '' && (
                <section className={`room-surface is-${tab}`} aria-labelledby="room-section-title">
                  <header className="room-surface-head">
                    <Link
                      to={base}
                      className="room-surface-back"
                      aria-label="Back to the whole room"
                    >
                      <ArrowLeft size={20} />
                    </Link>
                    <div>
                      <p>
                        {tab === 'plans'
                          ? 'PINNED TO YOUR CORKBOARD'
                          : tab === 'people'
                            ? 'THE PHONE ON YOUR DESK'
                            : 'A NOTE ON THE DOOR'}
                      </p>
                      <h2 id="room-section-title" ref={surfaceHeading} tabIndex={-1}>
                        {tab === 'plans'
                          ? 'Plans worth stepping out for'
                          : tab === 'people'
                            ? 'Your people'
                            : 'Make it yours'}
                      </h2>
                    </div>
                  </header>
                  <div className="room-surface-content">
                    {tab === 'plans' && (
                      <div className="space-y-6">
                        <ProfileEvents username={profile.username} />
                        {isSelf && <SavedEvents embedded />}
                      </div>
                    )}
                    {tab === 'people' && isSelf && <Connections embedded />}
                    {tab === 'settings' && isSelf && <SettingsTab me={me} />}
                  </div>
                </section>
              )}
            </main>
          </>
        )}
      </div>
    </div>
  );
};

export default Room;
