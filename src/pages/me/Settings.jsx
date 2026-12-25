import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { useMe, useUpdateMe, useSetLocation, useClearLocation, useDeleteMe } from '../../api/users';
import { logout } from '../../redux/slices/authSlice';
import UsernameField from '../../components/account/UsernameField';
import PronounsPicker from '../../components/account/PronounsPicker';
import AvatarGrid from '../../components/account/AvatarGrid';
import LocationChooser from '../../components/account/LocationChooser';
import SocialsEditor from '../../components/account/SocialsEditor';
import EmailSettings from '../../components/account/EmailSettings';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import DangerButton from '../../components/buttons/DangerButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';
import Credits from '../../components/shades/Credits';
import { normalizeUsername, pronounsError } from '../../utils/profileRules';
import '../../components/account/account.css';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';

const errorMessage = (err, fallback) => err?.response?.data?.message || fallback;

const ProfileSection = ({ me }) => {
  const update = useUpdateMe();
  const [username, setUsername] = useState(me.username);
  const [usernameStatus, setUsernameStatus] = useState({ state: 'ok' });
  const [pronouns, setPronouns] = useState(me.pronouns || '');
  const [avatarId, setAvatarId] = useState(me.avatarId);

  const changed =
    normalizeUsername(username) !== me.username ||
    (pronouns.trim() || null) !== (me.pronouns || null) ||
    avatarId !== me.avatarId;
  const valid = usernameStatus.state === 'ok' && !pronounsError(pronouns);

  return (
    <form
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const patch = {};
        if (normalizeUsername(username) !== me.username)
          patch.username = normalizeUsername(username);
        if ((pronouns.trim() || null) !== (me.pronouns || null)) patch.pronouns = pronouns.trim();
        if (avatarId !== me.avatarId) patch.avatarId = avatarId;
        await update
          .mutateAsync(patch)
          .catch((err) => toast.error(errorMessage(err, 'Couldn’t save.')));
      }}
    >
      <div className="space-y-1">
        <UsernameField
          value={username}
          onChange={setUsername}
          onStatus={setUsernameStatus}
          current={me.username}
        />
        <p className="text-xs text-slate-500">You can change your username once every 30 days.</p>
      </div>
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-wider text-slate-400">Pronouns (optional)</p>
        <PronounsPicker value={pronouns} onChange={setPronouns} />
      </div>
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-wider text-slate-400">Avatar</p>
        <AvatarGrid value={avatarId} onChange={setAvatarId} />
      </div>
      <PrimaryButton
        type="submit"
        className="w-full"
        disabled={!changed || !valid || update.isPending}
      >
        {update.isPending ? 'Saving…' : 'Save profile'}
      </PrimaryButton>
    </form>
  );
};

const LocationSection = ({ me }) => {
  const setLocation = useSetLocation();
  const clearLocation = useClearLocation();
  const [selection, setSelection] = useState(null);
  const [editing, setEditing] = useState(!me.location?.h3Cell);
  const [confirmRemove, setConfirmRemove] = useState(false);

  // A chosen place is only saved after the person confirms (it moves their dot).
  const confirmMove = () =>
    setLocation
      .mutateAsync({ h3Cell: selection.h3Cell, areaKey: selection.areaKey })
      .then(() => {
        setEditing(false);
        setSelection(null);
      })
      .catch((err) => {
        setSelection(null);
        toast.error(errorMessage(err, 'Couldn’t update your location.'));
      });

  if (!editing && me.location?.h3Cell) {
    return (
      <div className="space-y-3">
        <p className="acct-note">
          Your dot is in <strong>{me.location.localityName}</strong>, within about a kilometre of
          where you chose.
        </p>
        <div className="flex gap-2">
          <SecondaryButton onClick={() => setEditing(true)}>Change location</SecondaryButton>
          <SecondaryButton onClick={() => setConfirmRemove(true)}>Remove</SecondaryButton>
        </div>
        <ConfirmDialog
          open={confirmRemove}
          title="Remove your location?"
          description="Your dot won’t be placed on the globe until you add a location again."
          confirmLabel="Remove location"
          loading={clearLocation.isPending}
          onCancel={() => setConfirmRemove(false)}
          onConfirm={async () => {
            await clearLocation.mutateAsync().catch(() => {});
            setConfirmRemove(false);
            setEditing(true);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!me.location?.h3Cell && (
        <p className="acct-note" data-tone="warn">
          No location yet, so your dot isn’t placed on the globe.
        </p>
      )}
      <LocationChooser value={selection} onChange={setSelection} />
      <ConfirmDialog
        open={Boolean(selection)}
        title={me.location?.h3Cell ? 'Move your dot here?' : 'Place your dot here?'}
        description={`Your dot will sit within about a kilometre of ${
          !selection || selection.label.startsWith('Near ') ? 'where you are now' : selection.label
        }.${me.location?.h3Cell ? ' People will see it there instead of your current area.' : ''}`}
        confirmLabel={me.location?.h3Cell ? 'Move my dot' : 'Place my dot'}
        loading={setLocation.isPending}
        onCancel={() => setSelection(null)}
        onConfirm={confirmMove}
      />
      {me.location?.h3Cell && (
        <SecondaryButton onClick={() => setEditing(false)}>Cancel</SecondaryButton>
      )}
    </div>
  );
};

/** Settings. `embedded`: inside Room (Phase 42), which draws the header and the page. */
const Settings = ({ embedded = false }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const deleteMe = useDeleteMe();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div
      className={embedded ? 'space-y-6' : 'panel-page max-w-xl mx-auto pt-24 pb-12 px-4 space-y-6'}
    >
      {!embedded && (
        <>
          <SecondaryButton onClick={() => navigate('/room')} className="text-xs">
            ← Back to your room
          </SecondaryButton>
          <PanelHead
            kana={VOICE.settings.kana}
            kicker={VOICE.settings.kicker}
            title={VOICE.settings.title}
            accent={VOICE.settings.accent}
          />
        </>
      )}

      {me && (
        <>
          <section className="card-soft space-y-3">
            <h2 className="ph-label">Profile</h2>
            <ProfileSection key={me.updatedAt} me={me} />
          </section>

          <section className="card-soft space-y-3">
            <h2 className="ph-label">Location</h2>
            <LocationSection me={me} />
          </section>

          <section className="card-soft space-y-3">
            <header className="space-y-1">
              <h2 className="ph-label">Socials</h2>
              <p className="text-sm text-slate-600">
                Only people you’ve connected with can see these.
              </p>
            </header>
            <SocialsEditor
              initial={me.socials}
              saving={update.isPending}
              onSave={(socials) =>
                update
                  .mutateAsync({ socials })
                  .catch((err) => toast.error(errorMessage(err, 'Couldn’t save socials.')))
              }
            />
          </section>

          <section className="card-soft space-y-3" aria-labelledby="room-pref-title">
            <h2 id="room-pref-title" className="ph-label">
              Room
            </h2>
            <label className="flex items-start gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                className="mt-1"
                checked={me.openRoom !== false}
                onChange={(e) =>
                  update
                    .mutateAsync({ openRoom: e.target.checked })
                    .catch((err) => toast.error(errorMessage(err, 'Couldn’t save that.')))
                }
              />
              <span>
                Anyone with my link can see my whole room
                <span className="block text-xs text-slate-500">
                  Off: they see only your #1 song, film and book. People on Shades who have filled a
                  shade can always see it all.
                </span>
              </span>
            </label>
          </section>

          <section className="card-soft space-y-3" aria-labelledby="plans-pref-title">
            <h2 id="plans-pref-title" className="ph-label">
              Plans
            </h2>
            <label className="flex items-start gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                className="mt-1"
                checked={me.showPlans !== false}
                onChange={(e) =>
                  update
                    .mutateAsync({ showPlans: e.target.checked })
                    .catch((err) => toast.error(errorMessage(err, 'Couldn’t save that.')))
                }
              />
              <span>
                Show my events on my profile
                <span className="block text-xs text-slate-500">
                  What I’m going to, events I’ve saved and ones I’ve been to. Only signed-in people
                  see them, never anyone you’ve blocked.
                </span>
              </span>
            </label>
          </section>

          <section className="card-soft space-y-3" aria-labelledby="email-title">
            <h2 id="email-title" className="ph-label">
              Emails
            </h2>
            <EmailSettings me={me} />
          </section>
        </>
      )}

      <section className="card-soft space-y-3" aria-labelledby="intro-title">
        <h2 id="intro-title" className="ph-label">
          Intro
        </h2>
        <p className="text-sm text-slate-600">Watch the welcome again, over the globe.</p>
        <SecondaryButton onClick={() => navigate('/?intro=1')}>Replay intro</SecondaryButton>
      </section>

      <section className="card-soft space-y-2" aria-labelledby="credits-title">
        <h2 id="credits-title" className="ph-label">
          Credits
        </h2>
        <Credits />
      </section>

      <section className="card-soft space-y-3">
        <h2 className="text-base font-semibold text-error">Delete account</h2>
        <p className="text-sm text-slate-600">
          Permanently removes your account, shades, fist bumps and connections.
        </p>
        <DangerButton onClick={() => setConfirmDelete(true)}>Delete my account</DangerButton>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        destructive
        title="Delete your account"
        description="This is permanent. We can’t recover your shades, conversations or connections."
        confirmLabel="Delete"
        loading={deleteMe.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await deleteMe.mutateAsync();
            dispatch(logout());
            navigate('/', { replace: true });
          } catch (err) {
            toast.error(errorMessage(err, 'Couldn’t delete your account.'));
          }
        }}
      />
    </div>
  );
};

export default Settings;
