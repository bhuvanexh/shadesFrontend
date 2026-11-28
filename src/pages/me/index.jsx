import { Link, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Settings as SettingsIcon, Shield, Users } from 'lucide-react';
import { useLogout } from '../../api/auth';
import { useMe } from '../../api/users';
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
import './me.css';

const Me = () => {
  const { data: me, isLoading, isError, refetch } = useMe();
  const { data: myShades = [] } = useMyShades();
  const logout = useLogout();
  const navigate = useNavigate();
  const [sharing, setSharing] = useState(false);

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
      <section className="card-soft me-header">
        <div className="flex items-center gap-3.5 min-w-0">
          <Avatar avatarId={me?.avatarId} username={me?.username} size="xl" />
          {/* flex-1 + no sibling fighting for width (Settings moved below): the username gets the
              whole row, so it only truncates when it genuinely has to. */}
          <div className="min-w-0 flex-1 space-y-0.5">
            <h1 className="text-xl font-semibold text-slate-800 truncate">@{me?.username}</h1>
            {me?.pronouns && <p className="text-xs text-slate-500">{me.pronouns}</p>}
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
            <p className="text-xs text-slate-400">{isGuest ? 'Guest dot' : me?.email}</p>
          </div>
        </div>
        {/* An icon on its own, right-aligned, below the identity row: the gear is unambiguous
            here (it's the only control in its row), and it no longer eats into the username's
            width by sitting beside it. */}
        <div className="me-header-foot">
          <Link
            to="/me/settings"
            aria-label="Settings"
            title="Settings"
            className="inline-flex items-center justify-center w-10 h-10 rounded-pill text-slate-600 hover:text-slate-800 hover:bg-cream-100 transition-colors duration-200"
          >
            <SettingsIcon className="w-[18px] h-[18px]" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <nav className="flex flex-wrap gap-2" aria-label="Account">
        <Link to="/saved" className="pill inline-flex items-center gap-1.5 py-2">
          <Heart className="w-3.5 h-3.5" aria-hidden="true" /> Saved plans
        </Link>
        <Link to="/connections" className="pill inline-flex items-center gap-1.5 py-2">
          <Users className="w-3.5 h-3.5" aria-hidden="true" /> Connections
        </Link>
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

      {myShades.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <PrimaryButton onClick={() => setSharing(true)}>Share my card</PrimaryButton>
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
          <h2 className="text-base font-semibold text-slate-800">Your shades</h2>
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
