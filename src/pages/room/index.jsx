import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Flag, LogOut, Plus, Share2, Shield, ShieldOff, X } from 'lucide-react';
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
import { tabFrom, tabsFor } from './roomLogic';
import '../me/me.css';
import './room.css';

// Room (Phase 42, spec §8): a person's whole page, full screen over the map (the one map stays
// loaded behind it). /room is yours: Room · Plans · People · Settings. /u/:username is someone
// else's room: Room · Plans, with the match, fist bump and socials as before. The server decides
// what a viewer may see (canViewFull, socials); this page draws whatever comes back.

const Header = ({ profile, onClose }) => (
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
    <button type="button" className="room-close" aria-label="Close room" onClick={onClose}>
      <X size={20} />
    </button>
  </header>
);

const Tabs = ({ tabs, current, base }) => (
  <nav className="room-tabs" aria-label="Room sections">
    {tabs.map((t) => (
      <Link
        key={t.id || 'room'}
        to={t.id ? `${base}/${t.id}` : base}
        replace
        aria-current={current === t.id ? 'page' : undefined}
      >
        {t.label}
      </Link>
    ))}
  </nav>
);

/** Your room: sharing, the walls, and the guest nudges. */
const MyRoom = ({ profile, me }) => {
  const [sharing, setSharing] = useState(false);
  const isGuest = me?.role === 'guest';
  const shades = profile.unlockedShades || (profile.shades || []).map((s) => s.shade);
  return (
    <div className="space-y-5">
      <RoomScene profile={profile} editable />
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
const TheirRoom = ({ profile, onBlocked, onLeave }) => {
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
      <RoomScene profile={profile} onLeave={onLeave} />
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
  const segment = (params['*'] || '').split('/')[0];

  const close = () => (location.key !== 'default' ? navigate(-1) : navigate('/'));
  // Back to the globe, never back into a tab of the same room.
  const leave = () => navigate({ pathname: '/', search: '' });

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
      role="dialog"
      aria-modal="true"
      aria-label={username ? `@${username}’s room` : 'Room'}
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
            <Tabs tabs={tabsFor(isSelf)} current={tab} base={base} />
            <main className="room-body">
              {tab === '' &&
                (isSelf ? (
                  <MyRoom profile={profile} me={me} />
                ) : (
                  <TheirRoom profile={profile} onBlocked={leave} onLeave={leave} />
                ))}
              {tab === 'plans' && (
                <div className="space-y-6">
                  <ProfileEvents username={profile.username} />
                  {isSelf && <SavedEvents embedded />}
                </div>
              )}
              {tab === 'people' && isSelf && <Connections embedded />}
              {tab === 'settings' && isSelf && <SettingsTab me={me} />}
            </main>
          </>
        )}
      </div>
    </div>
  );
};

export default Room;
