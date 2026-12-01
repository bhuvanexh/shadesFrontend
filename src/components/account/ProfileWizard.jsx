import { useMemo, useState } from 'react';
import UsernameField from './UsernameField';
import PronounsPicker from './PronounsPicker';
import AvatarGrid from './AvatarGrid';
import LocationChooser from './LocationChooser';
import PrimaryButton from '../buttons/PrimaryButton';
import SecondaryButton from '../buttons/SecondaryButton';
import { AVATAR_IDS } from '../../constants/profile';
import { normalizeUsername, pronounsError } from '../../utils/profileRules';
import './account.css';

const STEPS = [
  {
    id: 'username',
    title: 'Pick a username',
    hint: 'This is how people see you. No real names needed.',
  },
  { id: 'pronouns', title: 'Pronouns', hint: 'Optional. Shown on your profile.' },
  { id: 'avatar', title: 'Choose an avatar', hint: 'You can change it any time.' },
  { id: 'location', title: 'Where’s your dot?', hint: 'Your area in Delhi NCR.' },
  { id: 'age', title: 'One last thing', hint: '' },
];

const SERVER_ERROR_STEP = {
  USERNAME_UNAVAILABLE: 'username',
  INVALID_PRONOUNS: 'pronouns',
  INVALID_AVATAR: 'avatar',
  OUTSIDE_NCR: 'location',
  INVALID_CELL: 'location',
  AGE_NOT_CONFIRMED: 'age',
};

/**
 * The account-creation sheet (spec §4.4, Phase 1): username → pronouns → avatar → location →
 * 18+ → done. Nothing is created until the last step; `onSubmit(profile)` receives
 * { username, pronouns, avatarId, h3Cell | null, ageConfirmed: true } and should throw the API
 * error on failure so the sheet can jump back to the step that needs fixing.
 */
const ProfileWizard = ({ onSubmit, submitLabel = 'Create my dot', intro }) => {
  const [step, setStep] = useState(0);
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState({ state: 'idle' });
  const [pronouns, setPronouns] = useState('');
  const [avatarId, setAvatarId] = useState(
    () => AVATAR_IDS[Math.floor(Math.random() * AVATAR_IDS.length)],
  );
  const [location, setLocation] = useState(null);
  const [skipWarning, setSkipWarning] = useState(false);
  const [locationSkipped, setLocationSkipped] = useState(false);
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const current = STEPS[step];
  const canContinue = useMemo(() => {
    switch (current.id) {
      case 'username':
        return usernameStatus.state === 'ok' && normalizeUsername(username).length >= 3;
      case 'pronouns':
        return !pronounsError(pronouns);
      case 'avatar':
        return AVATAR_IDS.includes(avatarId);
      case 'location':
        return Boolean(location) || locationSkipped;
      case 'age':
        return ageConfirmed && !submitting;
      default:
        return false;
    }
  }, [
    current.id,
    usernameStatus,
    username,
    pronouns,
    avatarId,
    location,
    locationSkipped,
    ageConfirmed,
    submitting,
  ]);

  const goTo = (id) => setStep(STEPS.findIndex((s) => s.id === id));

  const submit = async () => {
    setSubmitting(true);
    setServerError('');
    try {
      await onSubmit({
        username: normalizeUsername(username),
        pronouns: pronouns.trim() || null,
        avatarId,
        h3Cell: location?.h3Cell || null,
        areaKey: location?.areaKey || null,
        ageConfirmed: true,
      });
    } catch (err) {
      const data = err?.response?.data;
      setServerError(data?.message || 'Something went wrong. Please try again.');
      if (SERVER_ERROR_STEP[data?.code]) goTo(SERVER_ERROR_STEP[data.code]);
    } finally {
      setSubmitting(false);
    }
  };

  const next = () => {
    if (current.id === 'age') submit();
    else setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  return (
    <div className="space-y-5">
      {intro}
      <div className="acct-progress" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span key={s.id} data-done={i <= step} />
        ))}
      </div>
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-wider text-slate-400">
          Step {step + 1} of {STEPS.length}
        </p>
        <h2 className="text-xl font-semibold text-slate-800">{current.title}</h2>
        {current.hint && <p className="text-sm text-slate-600">{current.hint}</p>}
      </header>

      {current.id === 'username' && (
        <UsernameField
          value={username}
          onChange={setUsername}
          onStatus={setUsernameStatus}
          autoFocus
        />
      )}
      {current.id === 'pronouns' && <PronounsPicker value={pronouns} onChange={setPronouns} />}
      {current.id === 'avatar' && <AvatarGrid value={avatarId} onChange={setAvatarId} />}
      {current.id === 'location' && (
        <div className="space-y-3">
          <LocationChooser
            value={location}
            onChange={(selection) => {
              setLocation(selection);
              if (selection) {
                setLocationSkipped(false);
                setSkipWarning(false);
              }
            }}
          />
          {!location && !locationSkipped && !skipWarning && (
            <button
              type="button"
              className="btn-ghost text-sm w-full"
              onClick={() => setSkipWarning(true)}
            >
              Skip for now
            </button>
          )}
          {skipWarning && !location && (
            <div className="acct-note space-y-2" data-tone="warn" role="alert">
              <p>
                <strong>Your dot won’t be placed on the globe</strong> until you add a location. You
                can add it later in Settings.
              </p>
              <div className="flex gap-2">
                <SecondaryButton onClick={() => setSkipWarning(false)}>
                  Add location
                </SecondaryButton>
                <PrimaryButton
                  onClick={() => {
                    setLocationSkipped(true);
                    setSkipWarning(false);
                    setStep((s) => s + 1);
                  }}
                >
                  Skip anyway
                </PrimaryButton>
              </div>
            </div>
          )}
        </div>
      )}
      {current.id === 'age' && (
        <div className="space-y-3">
          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5"
              checked={ageConfirmed}
              onChange={(e) => setAgeConfirmed(e.target.checked)}
            />
            <span>I’m 18 or older.</span>
          </label>
          {locationSkipped && (
            <p className="acct-note" data-tone="warn">
              No location yet, so your dot won’t appear on the globe.
            </p>
          )}
        </div>
      )}

      {serverError && (
        <p className="acct-note" data-tone="warn" role="alert">
          {serverError}
        </p>
      )}

      <div className="flex gap-2 pt-1">
        {step > 0 && (
          <SecondaryButton onClick={() => setStep((s) => s - 1)} disabled={submitting}>
            Back
          </SecondaryButton>
        )}
        <PrimaryButton className="flex-1" onClick={next} disabled={!canContinue}>
          {current.id === 'age'
            ? submitting
              ? 'Creating…'
              : submitLabel
            : current.id === 'pronouns' && !pronouns
              ? 'Skip'
              : 'Continue'}
        </PrimaryButton>
      </div>
    </div>
  );
};

export default ProfileWizard;
