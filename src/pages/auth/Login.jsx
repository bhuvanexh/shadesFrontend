import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { authApi, useDevUsers, useStartSession } from '../../api/auth';
import introConfig from '../../intro/introConfig';
import GoogleSignInButton from '../../components/account/GoogleSignInButton';
import ProfileWizard from '../../components/account/ProfileWizard';
import Avatar from '../../components/data-display/Avatar';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import AuthShell from './AuthShell';
import track, { EVENTS } from '../../analytics/track';
import '../../components/account/account.css';

// Same-origin paths only: an absolute URL here would be an open redirect.
const safeNext = (raw) => (raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/');

/** Development-only "log in as demo user" picker (spec §4.3). Absent from production builds. */
const DevLoginPicker = ({ onSession }) => {
  const [open, setOpen] = useState(false);
  const devUsers = useDevUsers(open);
  return (
    <details className="acct-note" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer text-sm font-semibold">
        Development: log in as demo user
      </summary>
      <div className="mt-3 grid gap-2">
        {devUsers.isLoading && (
          <p className="acct-status" data-state="checking">
            Loading demo users…
          </p>
        )}
        {devUsers.isError && (
          <p className="acct-status" data-state="error">
            No dev login here. Is the API running in development with seeded demo users?
          </p>
        )}
        {(devUsers.data || []).map((user) => (
          <button
            key={user._id}
            type="button"
            className="acct-option flex items-center gap-3"
            onClick={async () => onSession(await authApi.devLogin(user._id))}
          >
            <Avatar avatarId={user.avatarId} username={user.username} size="sm" />
            <span className="flex-1 truncate">
              @{user.username}
              {user.role === 'admin' && <strong> · admin</strong>}
            </span>
            <span className="text-xs text-slate-500">{user.location?.localityName}</span>
          </button>
        ))}
      </div>
    </details>
  );
};

/**
 * Sign-in sheet (spec §4.1–4.3): Google or guest, then the profile sheet for new accounts.
 * Every "needs an account" action routes here with ?next= so people land back where they were.
 */
const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = useSelector((s) => s.auth.token);
  const startSession = useStartSession();
  const next = safeNext(searchParams.get('next'));

  // 'choose' → ('profile', with mode 'guest' | 'google')
  const [mode, setMode] = useState(null);
  const [googleToken, setGoogleToken] = useState(null);
  const [busy, setBusy] = useState(false);
  // New accounts continue to "fill one shade"; returning users go straight back.
  const [created, setCreated] = useState(false);

  useEffect(() => {
    // Already signed in (or just finished): go where they were headed.
    if (!token) return;
    navigate(created ? `/onboarding?next=${encodeURIComponent(next)}` : next, { replace: true });
  }, [token, navigate, next, created]);

  const finish = (session, message) => {
    startSession(session);
    if (message) toast.success(message);
  };

  const onGoogle = async (credential) => {
    setBusy(true);
    try {
      const result = await authApi.google({ idToken: credential });
      if (result.needsProfile) {
        setGoogleToken(credential);
        setMode('google');
      } else {
        finish(result, `Interlinked again, @${result.user.username}`);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Google sign-in failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const createAccount = async (profile) => {
    try {
      const session =
        mode === 'google'
          ? await authApi.google({ idToken: googleToken, profile })
          : await authApi.guest(profile);
      setCreated(true);
      track(EVENTS.ACCOUNT_CREATED, { kind: mode === 'google' ? 'google' : 'guest' });
      finish(session, profile.h3Cell ? 'Your dot is interlinked ✨' : 'Interlinked. Welcome in');
    } catch (err) {
      // A Google ID token lasts about an hour; ask for a fresh one rather than a dead end.
      if (mode === 'google' && err?.response?.status === 401) {
        toast.error('Your Google sign-in expired. Please continue with Google again.');
        setMode(null);
        setGoogleToken(null);
        return;
      }
      throw err;
    }
  };

  if (mode) {
    return (
      <AuthShell
        title={mode === 'google' ? 'finish your profile' : 'make your dot'}
        kicker={mode === 'google' ? 'google · almost in' : 'guest · no email needed'}
        kana="ドット"
      >
        <ProfileWizard
          onSubmit={createAccount}
          intro={
            mode === 'guest' ? (
              <p className="acct-note">
                Guest dots live in this browser. Clearing your site data deletes it, so you can save
                it with Google any time from your account.
              </p>
            ) : null
          }
        />
        <SecondaryButton className="w-full" onClick={() => setMode(null)}>
          Cancel
        </SecondaryButton>
      </AuthShell>
    );
  }

  // Someone who asked for People without an account (Phase 23).
  const forPeople = searchParams.get('reason') === 'people';
  return (
    <AuthShell
      title={forPeople ? introConfig.peopleBanner.title : 'join shades'}
      kicker={forPeople ? 'people need a dot' : 'one tap in'}
      kana={forPeople ? 'ピープル' : 'サインイン'}
      subtitle={
        forPeople
          ? introConfig.peopleBanner.subtitle
          : 'Find people in Delhi with your kind of taste.'
      }
    >
      <div className="space-y-4">
        {searchParams.get('suspended') === '1' && (
          <p className="acct-note" role="alert">
            This account is suspended, so you’ve been signed out.
          </p>
        )}
        <GoogleSignInButton onCredential={onGoogle} oneTap disabled={busy} />
        <p className="text-xs text-slate-500 text-center">
          Google accounts can send and receive fist bumps and get email updates.
        </p>
        <div className="acct-divider">or</div>
        <SecondaryButton className="w-full" onClick={() => setMode('guest')} disabled={busy}>
          Continue as guest
        </SecondaryButton>
        <p className="text-xs text-slate-500 text-center">
          No email needed. You can save your dot with Google later.
        </p>
        {import.meta.env.DEV && (
          <DevLoginPicker onSession={(s) => finish(s, `Signed in as @${s.user.username}`)} />
        )}
      </div>
    </AuthShell>
  );
};

export default Login;
