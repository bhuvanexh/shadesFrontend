import { Link, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Plus, Settings as SettingsIcon, Share2, Shield, Users } from 'lucide-react';
import { useLogout } from '../../api/auth';
import { useMe } from '../../api/users';
import { useFeatureFlag } from '../../api/config';
import { useMyShades } from '../../api/shades';
import { OTHER_SHADE, shadeRegistry, SHADE_IDS } from '../../shades/registry';
import ShadeSummaryCard from '../../components/shades/ShadeSummaryCard';
import Avatar from '../../components/data-display/Avatar';
import LocationLabel from '../../components/data-display/LocationLabel';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import SaveDotWithGoogle from '../../components/account/SaveDotWithGoogle';
import ShareCardDialog from '../../components/share/ShareCardDialog';
import InterlinkedInviteButton from '../../components/share/InterlinkedInviteButton';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import { useState } from 'react';
import Soon from '../../components/feedback/Soon';
import useTimeTheme from '../../theme/useTimeTheme';
import { THEME_DIAL } from '../../theme/copy';
import './me.css';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';

const Me = () => {
  const { data: me, isLoading, isError, refetch } = useMe();
  const submissionsOn = useFeatureFlag('eventSubmissions');
  const { data: myShades = [] } = useMyShades();
  const logout = useLogout();
  const navigate = useNavigate();
  const [sharing, setSharing] = useState(false);
  const { mode: lighting, setMode: setLighting } = useTimeTheme();

  if (isLoading) {
    return (
      <div className="panel-page pt-2">
        <PanelSkeleton label="Loading your account" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="panel-page pt-24 max-w-xl mx-auto">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const unlockedIds = new Set(myShades.map((s) => s.shade));
  const isGuest = me?.role === 'guest';

  return (
    <div className="panel-page max-w-2xl mx-auto pt-24 pb-12 px-4 space-y-6">
      <PanelHead kana={VOICE.me.kana} kicker={VOICE.me.kicker} />
      <section className="card-soft card-hud me-header">
        <div className="flex items-center gap-3.5 min-w-0">
          <Avatar avatarId={me?.avatarId} username={me?.username} size="xl" />
          {/* A touch of top padding settles the text block a little lower than dead-centre on the
              avatar, which otherwise reads as the text sitting too high. */}
          <div className="min-w-0 flex-1 pt-1">
            <h1 className="text-xl font-semibold text-slate-800 truncate">@{me?.username}</h1>
            {me?.pronouns && <p className="text-xs text-slate-500 mt-0.5">{me.pronouns}</p>}
            {/* Settings sits at the right edge of this row, by the location (or the prompt to add
                one). Absolutely positioned and vertically centred on the row (me.css), so the
                44px button never forces this row — and the stack below it — taller than the text
                actually needs; a touch more space than usual above it, since pronouns sit right
                above. */}
            <div className="relative pr-11 mt-1.5">
              {me?.location?.localityName ? (
                <LocationLabel placeName={me.location.localityName} />
              ) : (
                <p className="text-xs text-slate-500">
                  No location yet, so your dot isn’t on the globe.{' '}
                  <Link to="/me/settings" className="underline">
                    Add one
                  </Link>
                </p>
              )}
              <Link
                to="/me/settings"
                aria-label="Settings"
                title="Settings"
                className="me-settings-btn"
              >
                <SettingsIcon aria-hidden="true" />
              </Link>
            </div>
            <p className="text-xs text-slate-400 mt-1">{isGuest ? 'Guest dot' : me?.email}</p>
          </div>
        </div>
      </section>

      <nav className="flex flex-wrap gap-2" aria-label="Account">
        <Link to="/saved" className="pill inline-flex items-center gap-1.5 py-2">
          <Heart className="w-3.5 h-3.5" aria-hidden="true" /> Saved plans
        </Link>
        <Link to="/connections" className="pill inline-flex items-center gap-1.5 py-2">
          <Users className="w-3.5 h-3.5" aria-hidden="true" /> Connections
        </Link>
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
        {/* Day / Night (Phase 38c): on phones this is the only place to switch it. */}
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

      {myShades.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <PrimaryButton
            onClick={() => setSharing(true)}
            className="inline-flex items-center gap-2 px-4"
          >
            <Share2 size={16} aria-hidden="true" /> Share my card
          </PrimaryButton>
          <InterlinkedInviteButton username={me?.username} />
          <ShareCardDialog
            open={sharing}
            onClose={() => setSharing(false)}
            username={me?.username}
            shades={myShades.map((s) => s.shade)}
          />
        </div>
      )}

      {isGuest && me?.bumpAttemptCount > 0 && (
        <p className="guest-bump-nudge" role="status">
          {me.bumpAttemptCount} {me.bumpAttemptCount === 1 ? 'person' : 'people'} wanted to
          fist-bump you. Save your dot with Google to receive them.
        </p>
      )}
      {isGuest && <SaveDotWithGoogle guestUsername={me?.username} />}

      <section className="space-y-3">
        <header className="flex items-center justify-between">
          <h2 className="ph-label">{VOICE.me.shades}</h2>
          <span className="me-shades-count">
            {myShades.length} of {SHADE_IDS.length} filled
          </span>
        </header>

        <div className="space-y-3">
          {myShades.map((shade) => (
            <ShadeSummaryCard key={shade.shade} shade={shade} editable />
          ))}

          {SHADE_IDS.filter((id) => !unlockedIds.has(id)).map((id) => {
            const def = shadeRegistry[id];
            const Icon = def.icon;
            return (
              <Link
                key={id}
                to={`/shades/${id}/edit`}
                className={`card-soft-sm shade-summary-card shade-summary-card--${id} flex items-center gap-3 hover:shadow-soft-md transition-shadow`}
              >
                <span className="shade-summary-icon shade-summary-icon--lg" aria-hidden="true">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800">{def.name}</h3>
                  <p className="text-xs text-slate-500">
                    {def.lists.map((l) => l.label).join(' · ')}
                  </p>
                </div>
                <SecondaryButton className="text-xs py-2 px-4">Fill</SecondaryButton>
              </Link>
            );
          })}

          <Soon
            as="div"
            className="card-soft-sm shade-summary-card flex items-center gap-3"
            aria-label={`${OTHER_SHADE.name}, coming soon`}
          >
            <span className="shade-summary-icon shade-summary-icon--lg" aria-hidden="true">
              <OTHER_SHADE.icon className="w-5 h-5" />
            </span>
            <h3 className="flex-1 font-semibold text-slate-800">{OTHER_SHADE.name}</h3>
          </Soon>
        </div>
      </section>
    </div>
  );
};

export default Me;
