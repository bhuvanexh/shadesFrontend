import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShieldOff, Flag, UserPlus, MessageCircle, PenLine } from 'lucide-react';
import Avatar from '../../../components/data-display/Avatar';
import LocationLabel from '../../../components/data-display/LocationLabel';
import PrimaryButton from '../../../components/buttons/PrimaryButton';
import SecondaryButton from '../../../components/buttons/SecondaryButton';
import { shadeRegistry } from '../../../shades/registry';
import { useSendConnection } from '../../../api/connections';
import { useBlock, useReport } from '../../../api/moderation';
import { useState } from 'react';
import ConfirmDialog from '../../../components/feedback/ConfirmDialog';

// Renders the inner body of a profile drawer / public profile page.
// Visibility rules are server-enforced — the backend strips socialLinks and
// exact coordinates when the requester is not self / not a connection. We just
// render whatever shape we get back.
const ProfileBody = ({ profile, onClose, hideActions = false }) => {
  const dispatch = useDispatch();
  const selfId = useSelector((s) => s.auth.user?._id);
  const sendConnection = useSendConnection();
  const block = useBlock();
  const report = useReport();
  const [confirmBlock, setConfirmBlock] = useState(false);

  if (!profile) return null;

  const isSelf = profile.isSelf || String(profile._id) === String(selfId);
  const connected = !!profile.isConnected;

  const handleConnect = async () => {
    try {
      await sendConnection.mutateAsync({ toUserId: profile._id, note: '' });
    } catch (_) { /* toast in hook */ }
  };

  const handleReport = async () => {
    const reason = window.prompt('What is wrong with this profile (3+ chars)');
    if (!reason || reason.trim().length < 3) return;
    await report.mutateAsync({ targetType: 'user', targetId: profile._id, reason: reason.trim() }).catch(() => {});
  };

  const handleBlock = async () => {
    await block.mutateAsync(profile._id).catch(() => {});
    setConfirmBlock(false);
    onClose?.();
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <Avatar src={profile.avatar?.url} username={profile.username} size="lg" />
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-slate-800 truncate">{profile.username}</h2>
          <LocationLabel
            locationLabel={profile.locationLabel}
            granularity={profile.locationGranularity}
            location={profile.location}
          />
        </div>
      </header>

      <div className="space-y-3">
        {(profile.shades || []).length === 0 ? (
          <p className="text-sm text-slate-600">No shades unlocked yet.</p>
        ) : (
          (profile.shades || []).map((shadeData) => {
            const def = shadeRegistry[shadeData.shade];
            if (!def) return null;
            const ShadeCard = def.Card;
            return (
              <div key={shadeData.shade} className="relative">
                <ShadeCard data={shadeData.data} />
                {isSelf && (
                  <Link
                    to={`/shades/${shadeData.shade}/edit`}
                    className="absolute top-3 right-3 btn-ghost text-xs inline-flex items-center gap-1"
                  >
                    <PenLine className="w-3 h-3" /> Edit
                  </Link>
                )}
              </div>
            );
          })
        )}
      </div>

      {connected && profile.socialLinks && (
        <section className="card-soft-sm space-y-1">
          <p className="text-xs uppercase tracking-wider text-slate-400">Social</p>
          <ul className="text-sm text-slate-600 space-y-1">
            {Object.entries(profile.socialLinks)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <li key={k}>
                  <span className="capitalize text-slate-400 mr-2">{k}:</span>
                  <a
                    href={v}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-periwinkle-600 hover:text-periwinkle-700"
                  >
                    {v}
                  </a>
                </li>
              ))}
          </ul>
        </section>
      )}

      {!hideActions && !isSelf && (
        <div className="flex flex-wrap gap-2 pt-1">
          {connected ? (
            <PrimaryButton
              onClick={() => {
                onClose?.();
                window.location.assign('/conversations');
              }}
              className="inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" /> Open conversation
            </PrimaryButton>
          ) : (
            <PrimaryButton
              onClick={handleConnect}
              disabled={sendConnection.isPending}
              className="inline-flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" /> Send connection request
            </PrimaryButton>
          )}
          <SecondaryButton onClick={() => setConfirmBlock(true)} className="inline-flex items-center gap-2">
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
        title={`Block ${profile.username}`}
        description="They will no longer see you on the globe or be able to message you."
        confirmLabel="Block"
        onConfirm={handleBlock}
        onCancel={() => setConfirmBlock(false)}
        loading={block.isPending}
      />
    </div>
  );
};

export default ProfileBody;
