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

// Three steps (Phase 36; was five): who you are, how you look, where your dot goes.
const STEPS = [
  {
    id: 'you',
    title: 'Pick a username',
    hint: 'This is how people see you. No real names needed.',
  },
  { id: 'avatar', title: 'Choose an avatar', hint: 'You can change it any time.' },
  { id: 'where', title: 'Where’s your dot?', hint: 'Your area in Delhi NCR.' },
];

const SERVER_ERROR_STEP = {
  USERNAME_UNAVAILABLE: 'you',
  INVALID_PRONOUNS: 'you',
  INVALID_AVATAR: 'avatar',
  OUTSIDE_NCR: 'where',
  INVALID_CELL: 'where',
  AGE_NOT_CONFIRMED: 'where',
};

/**
 * The account-creation sheet (spec §4.4; Phase 36): username and pronouns → avatar → location and
 * 18+ → done. Nothing is created until the last step; `onSubmit(profile)` receives
 * { username, pronouns, avatarId, h3Cell | null, ageConfirmed: true } and should throw the API
 * error on failure so the sheet can jump back to the step that needs fixing.
 */
const ProfileWizard = ({ onSubmit, submitLabel = 'Create my dot', intro, onCancel }) => {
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
      case 'you':
        return (
          usernameStatus.state === 'ok' &&
          normalizeUsername(username).length >= 3 &&
          !pronounsError(pronouns)
        );
      case 'avatar':
        return AVATAR_IDS.includes(avatarId);
      case 'where':
        return (Boolean(location) || locationSkipped) && ageConfirmed && !submitting;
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
    if (current.id === 'where') submit();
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

      {current.id === 'you' && (
        <div className="space-y-5">
          <UsernameField
            value={username}
            onChange={setUsername}
            onStatus={setUsernameStatus}
            autoFocus
          />
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              Pronouns <span className="font-normal text-slate-500">· optional</span>
            </p>
            <PronounsPicker value={pronouns} onChange={setPronouns} />
          </div>
        </div>
      )}
      {current.id === 'avatar' && (
        // Only the list scrolls, so the buttons below stay on screen (Phase 36b).
        <div className="acct-avatars-scroll">
          <AvatarGrid value={avatarId} onChange={setAvatarId} />
        </div>
      )}
      {current.id === 'where' && (
        <div className="space-y-4">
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
                <SecondaryButton className="btn-sm" onClick={() => setSkipWarning(false)}>
                  Add location
                </SecondaryButton>
                <PrimaryButton
                  className="btn-sm"
                  onClick={() => {
                    setLocationSkipped(true);
                    setSkipWarning(false);
                  }}
                >
                  Skip anyway
                </PrimaryButton>
              </div>
            </div>
          )}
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
        {step > 0 ? (
          <SecondaryButton
            className="btn-sm"
            onClick={() => setStep((s) => s - 1)}
            disabled={submitting}
          >
            Back
          </SecondaryButton>
        ) : (
          onCancel && (
            <SecondaryButton className="btn-sm" onClick={onCancel}>
              Cancel
            </SecondaryButton>
          )
        )}
        <PrimaryButton className="btn-sm flex-1" onClick={next} disabled={!canContinue}>
          {current.id === 'where' ? (submitting ? 'Creating…' : submitLabel) : 'Continue'}
        </PrimaryButton>
      </div>
    </div>
  );
};

export default ProfileWizard;
