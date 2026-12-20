import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import Avatar from '../../components/data-display/Avatar';
import SocialsList from '../../components/data-display/SocialsList';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';
import SaveDotWithGoogle from '../../components/account/SaveDotWithGoogle';
import FistMoment from '../../components/profile/FistMoment';
import {
  bumpError,
  useAcceptBump,
  useConnections,
  useIncomingBumps,
  useOutgoingBumps,
  useRemoveConnection,
  useWithdrawBump,
} from '../../api/fistbumps';
import Soon from '../../components/feedback/Soon';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';

const Person = ({ user, children, aside }) => (
  <li className="conn-row">
    <Link to={`/u/${user.username}`} className="conn-who">
      <Avatar avatarId={user.avatarId} username={user.username} size="md" />
      <span className="min-w-0">
        <span className="conn-name">@{user.username}</span>
        <span className="conn-sub">
          {[user.pronouns, user.localityName].filter(Boolean).join(' · ')}
        </span>
      </span>
    </Link>
    {aside}
    {children}
  </li>
);

/** The account panel's connections (spec §9): bumps waiting for you, bumps you sent, connections. */
/** Fist bumps and connections. `embedded`: inside Room (Phase 42), which draws the header. */
const Connections = ({ embedded = false }) => {
  const me = useSelector((s) => s.auth.user);
  const isGuest = me?.role === 'guest';
  const incoming = useIncomingBumps({ enabled: !isGuest });
  const outgoing = useOutgoingBumps({ enabled: !isGuest });
  const connections = useConnections({ enabled: !isGuest });
  const accept = useAcceptBump();
  const withdraw = useWithdrawBump();
  const remove = useRemoveConnection();
  const [moment, setMoment] = useState(null);
  const [removing, setRemoving] = useState(null);

  if (isGuest) {
    return (
      <div className={embedded ? 'space-y-5' : 'panel-page space-y-5 pt-2'}>
        {!embedded && (
          <PanelHead
            kana={VOICE.connections.kana}
            kicker={VOICE.connections.kicker}
            title={VOICE.connections.title}
            accent={VOICE.connections.accent}
          />
        )}
        {me.bumpAttemptCount > 0 && (
          <p className="guest-bump-nudge" role="status">
            {me.bumpAttemptCount} {me.bumpAttemptCount === 1 ? 'person' : 'people'} wanted to
            fist-bump you. Save your dot with Google to receive them.
          </p>
        )}
        <p className="text-sm text-slate-500">
          Fist bumps are for dots saved with Google, both to send and to receive.
        </p>
        <SaveDotWithGoogle guestUsername={me.username} />
      </div>
    );
  }

  const loading = incoming.isLoading || outgoing.isLoading || connections.isLoading;
  return (
    <div className={embedded ? 'space-y-6' : 'panel-page space-y-6 pt-2'}>
      {!embedded && (
        <PanelHead
          kana={VOICE.connections.kana}
          kicker={VOICE.connections.kicker}
          title={VOICE.connections.title}
          accent={VOICE.connections.accent}
        />
      )}
      {loading && <PanelSkeleton label="Loading connections" />}

      <section className="space-y-2" aria-labelledby="bumps-in">
        <h2 id="bumps-in" className="conn-heading">
          Fist bumps for you <span>{incoming.data?.length || 0}</span>
        </h2>
        {incoming.data?.length ? (
          <ul className="conn-list">
            {incoming.data.map((b) => (
              <Person key={b._id} user={b.user}>
                {b.note && <p className="conn-note">“{b.note}”</p>}
                <PrimaryButton
                  className="conn-action"
                  disabled={accept.isPending}
                  onClick={() =>
                    accept
                      .mutateAsync(b._id)
                      .then(() => setMoment(b.user.username))
                      .catch((err) => toast.error(bumpError(err, 'Couldn’t accept.')))
                  }
                >
                  🤛 Fist my bump
                </PrimaryButton>
              </Person>
            ))}
          </ul>
        ) : (
          <p className="conn-empty">
            No fist bumps waiting. Ignored ones expire quietly after 30 days.
          </p>
        )}
      </section>

      <section className="space-y-2" aria-labelledby="bumps-out">
        <h2 id="bumps-out" className="conn-heading">
          You sent <span>{outgoing.data?.length || 0}</span>
        </h2>
        {outgoing.data?.length ? (
          <ul className="conn-list">
            {outgoing.data.map((b) => (
              <Person key={b._id} user={b.user}>
                <SecondaryButton
                  className="conn-action"
                  disabled={withdraw.isPending}
                  onClick={() =>
                    withdraw
                      .mutateAsync(b._id)
                      .then(() => toast('Fist bump withdrawn'))
                      .catch((err) => toast.error(bumpError(err)))
                  }
                >
                  Withdraw
                </SecondaryButton>
              </Person>
            ))}
          </ul>
        ) : (
          <p className="conn-empty">Nothing waiting. Find someone on the map and fist-bump them.</p>
        )}
      </section>

      <section className="space-y-2" aria-labelledby="conns">
        <h2 id="conns" className="conn-heading">
          Connected <span>{connections.data?.length || 0}</span>
        </h2>
        {connections.data?.length ? (
          <ul className="conn-list">
            {connections.data.map((c) => (
              <Person
                key={c.user._id}
                user={c.user}
                aside={
                  <Soon className="bump-chat-soon" aria-label="Chat, coming soon">
                    Chat
                  </Soon>
                }
              >
                <SocialsList socials={c.user.socials} />
                <button type="button" className="conn-remove" onClick={() => setRemoving(c.user)}>
                  Remove connection
                </button>
              </Person>
            ))}
          </ul>
        ) : (
          <p className="conn-empty">No connections yet.</p>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Remove @${removing?.username}?`}
        description="You stop seeing each other’s socials. They aren’t told."
        confirmLabel="Remove"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          remove
            .mutateAsync(removing._id)
            .then(() => setRemoving(null))
            .catch(() => toast.error('Couldn’t remove. Try again.'))
        }
        onCancel={() => setRemoving(null)}
      />
      {moment && <FistMoment username={moment} onDone={() => setMoment(null)} />}
    </div>
  );
};

export default Connections;
