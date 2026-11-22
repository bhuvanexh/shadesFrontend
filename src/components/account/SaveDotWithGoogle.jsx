import { useState } from 'react';
import toast from 'react-hot-toast';
import { authApi, useStartSession } from '../../api/auth';
import GoogleSignInButton from './GoogleSignInButton';
import ConfirmDialog from '../feedback/ConfirmDialog';
import './account.css';

/**
 * Guest → Google upgrade (spec §4.2). Links Google to the same account, keeping username, avatar,
 * location and shades. If that Google account already has a dot, ask before switching to it,
 * because switching deletes this guest dot.
 */
const SaveDotWithGoogle = ({ guestUsername }) => {
  const startSession = useStartSession();
  const [conflict, setConflict] = useState(null); // { credential, username }
  const [busy, setBusy] = useState(false);

  const upgrade = async (credential, confirmSwitch = false) => {
    setBusy(true);
    try {
      const session = await authApi.upgrade({ idToken: credential, confirmSwitch });
      startSession(session);
      setConflict(null);
      toast.success(
        session.switched
          ? `Signed in as @${session.user.username}`
          : 'Your dot is saved with Google ✨',
      );
    } catch (err) {
      const data = err?.response?.data;
      if (data?.code === 'GOOGLE_ACCOUNT_EXISTS' && data.details?.username) {
        setConflict({ credential, username: data.details.username });
      } else {
        toast.error(data?.message || 'Couldn’t save your dot. Try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card-soft space-y-3" aria-labelledby="save-dot-title">
      <header className="space-y-1">
        <h2 id="save-dot-title" className="text-base font-semibold text-slate-800">
          Save your dot with Google
        </h2>
        <p className="text-sm text-slate-600">
          You’re a guest. Your dot lives only in this browser: clearing site data deletes it. Saving
          with Google keeps everything and lets you send and receive fist bumps.
        </p>
      </header>
      <GoogleSignInButton onCredential={(credential) => upgrade(credential)} disabled={busy} />
      <ConfirmDialog
        open={Boolean(conflict)}
        destructive
        title="That Google account already has a dot"
        description={
          conflict
            ? `It belongs to @${conflict.username}. Switch to it? This guest dot (@${guestUsername}) and everything in it will be deleted.`
            : ''
        }
        confirmLabel={`Switch to @${conflict?.username || ''}`}
        cancelLabel="Keep this guest dot"
        loading={busy}
        onCancel={() => setConflict(null)}
        onConfirm={() => upgrade(conflict.credential, true)}
      />
    </section>
  );
};

export default SaveDotWithGoogle;
