import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Flag, Share2, ShieldOff } from 'lucide-react';
import Avatar from './Avatar';
import SocialsList from './SocialsList';
import SecondaryButton from '../buttons/SecondaryButton';
import ShadeSummaryCard from '../shades/ShadeSummaryCard';
import ConfirmDialog from '../feedback/ConfirmDialog';
import MatchBlock from '../profile/MatchBlock';
import FistBumpButton from '../profile/FistBumpButton';
import ProfileTabs from '../profile/ProfileTabs';
import ProfileEvents from '../events/ProfileEvents';
import { useBlock, useReport } from '../../api/moderation';
import ShareCardDialog from '../share/ShareCardDialog';
import InterlinkedInviteButton from '../share/InterlinkedInviteButton';
import PrimaryButton from '../buttons/PrimaryButton';
import track, { EVENTS } from '../../analytics/track';
import VOICE from '../../theme/voice';

const SHADE_LABEL = { music: 'Music', film: 'Film', books: 'Books' };

/**
 * A profile (spec §8). The server decides what this viewer may see: `canViewFull` says whether
 * the ranked lists (and the match) are included; `socials` only arrive for accepted connections.
 * This component renders whatever shape comes back.
 */
const ProfileBody = ({ profile, onClose }) => {
  const location = useLocation();
  const me = useSelector((s) => s.auth.user);
  const block = useBlock();
  const report = useReport();
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [sharing, setSharing] = useState(false);
  const gated = Boolean(profile) && !profile.canViewFull;
  useEffect(() => {
    if (gated) track(EVENTS.GATE_SHOWN, { reason: me ? 'shade' : 'account' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per gated profile
  }, [gated, profile?.username]);

  if (!profile) return null;
  const isSelf = profile.isSelf;

  const handleReport = async () => {
    const reason = window.prompt('What’s wrong with this profile? (3+ characters)');
    if (!reason || reason.trim().length < 3) return;
    await report
      .mutateAsync({ targetType: 'user', targetId: profile._id, reason: reason.trim() })
      .catch(() => {});
  };
  const handleBlock = async () => {
    await block.mutateAsync(profile._id).catch(() => {});
    setConfirmBlock(false);
    onClose?.();
  };

  return (
    <div className="profile-v3 space-y-5">
      <header className="flex items-center gap-3">
        <Avatar avatarId={profile.avatarId} username={profile.username} size="xl" />
        <div className="min-w-0">
          <p className="ph-kicker">
            <span className="ph-kana">{VOICE.profile.kana}</span>
            <span>{VOICE.profile.kicker}</span>
          </p>
          <h2 className="font-display text-2xl leading-tight truncate">@{profile.username}</h2>
          <p className="text-sm text-slate-500">
            {[profile.pronouns, profile.localityName].filter(Boolean).join(' · ')}
          </p>
          <div className="flex flex-wrap gap-2 mt-1">
            {profile.foundingNumber && (
              <span className="profile-badge profile-badge--founding">
                Founding dot #{profile.foundingNumber}
              </span>
            )}
            {profile.isGuest && <span className="profile-badge">Guest dot</span>}
          </div>
        </div>
      </header>

      {isSelf && (profile.unlockedShades || []).length > 0 && (
        <div className="flex flex-wrap gap-2">
          <PrimaryButton
            onClick={() => setSharing(true)}
            className="inline-flex items-center gap-2 px-4"
          >
            <Share2 size={16} aria-hidden="true" /> Share my card
          </PrimaryButton>
          <InterlinkedInviteButton username={profile.username} />
          <ShareCardDialog
            open={sharing}
            onClose={() => setSharing(false)}
            username={profile.username}
            shades={profile.unlockedShades}
          />
        </div>
      )}

      {!isSelf && profile.canViewFull && <MatchBlock userId={profile._id} />}

      {!isSelf && <FistBumpButton profile={profile} />}

      {profile.socials && Object.values(profile.socials).some(Boolean) && (
        <section className="card-soft-sm space-y-2">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            {isSelf ? 'Your socials (only connections see them)' : 'Socials'}
          </p>
          <SocialsList socials={profile.socials} />
        </section>
      )}

      <ProfileTabs
        shades={
          profile.canViewFull ? (
            <div className="space-y-3">
              {(profile.shades || []).length === 0 ? (
                <p className="text-sm text-slate-500">No shades filled yet.</p>
              ) : (
                profile.shades.map((shade) => (
                  <ShadeSummaryCard key={shade.shade} shade={shade} editable={isSelf} />
                ))
              )}
            </div>
          ) : (
            <section className="profile-gate space-y-3">
              <ul className="person-preview-tops">
                {Object.entries(profile.topItems || {})
                  .filter(([, item]) => item)
                  .map(([shade, item]) => (
                    <li key={shade}>
                      <span className="person-preview-shade">{SHADE_LABEL[shade]}</span>
                      <span className="person-preview-item">{item.title}</span>
                    </li>
                  ))}
              </ul>
              <p className="text-sm text-slate-500">
                Fill any shade to see @{profile.username}’s full lists and what you share.
              </p>
              <Link
                className="person-preview-cta"
                to={{ pathname: me ? '/onboarding' : '/login', search: location.search }}
              >
                Fill a shade
              </Link>
            </section>
          )
        }
        events={<ProfileEvents username={profile.username} />}
      />

      {!isSelf && (
        <div className="flex flex-wrap gap-2 pt-1">
          <SecondaryButton
            onClick={() => setConfirmBlock(true)}
            className="inline-flex items-center gap-2"
          >
            <ShieldOff className="w-4 h-4" /> Block
          </SecondaryButton>
          <SecondaryButton onClick={handleReport} className="inline-flex items-center gap-2">
            <Flag className="w-4 h-4" /> Report
          </SecondaryButton>
        </div>
      )}

      <ConfirmDialog
        open={confirmBlock}
        destructive
        title={`Block @${profile.username}`}
        description="You won’t see each other anywhere on Shades, and any fist bumps or connection between you end."
        confirmLabel="Block"
        onConfirm={handleBlock}
        onCancel={() => setConfirmBlock(false)}
        loading={block.isPending}
      />
    </div>
  );
};

export default ProfileBody;
