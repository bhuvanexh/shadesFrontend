import { useEffect, useState } from 'react';
import TextInput from '../inputs/TextInput';
import { usersApi } from '../../api/users';
import useDebounce from '../../hooks/useDebounce';
import { normalizeUsername, usernameShapeError } from '../../utils/profileRules';

/**
 * Username input with a live availability check (spec §4.4).
 * Reports { state: 'idle' | 'checking' | 'ok' | 'error', message } through onStatus.
 * `current` is the user's own name (settings), which always counts as available.
 */
const UsernameField = ({ value, onChange, onStatus, current, autoFocus }) => {
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const debounced = useDebounce(normalizeUsername(value), 350);

  useEffect(() => {
    let cancelled = false;
    const report = (next) => {
      if (cancelled) return;
      setStatus(next);
      onStatus?.(next);
    };
    if (!debounced) return report({ state: 'idle', message: '' });
    if (current && debounced === current) return report({ state: 'ok', message: 'That’s you.' });
    const shape = usernameShapeError(debounced);
    if (shape) return report({ state: 'error', message: shape });

    report({ state: 'checking', message: 'Checking…' });
    usersApi
      .usernameAvailable(debounced)
      .then((result) =>
        report(
          result.available
            ? { state: 'ok', message: `@${result.username} is yours if you want it.` }
            : { state: 'error', message: result.reason || 'That username is taken.' },
        ),
      )
      .catch(() => report({ state: 'error', message: 'Couldn’t check right now. Try again.' }));
    return () => {
      cancelled = true;
    };
    // onStatus is a callback from the parent; re-running on its identity would re-check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, current]);

  return (
    <div className="space-y-1">
      <TextInput
        name="username"
        label="Username"
        value={value}
        onChange={(e) => onChange(e.target.value.toLowerCase().replace(/\s+/g, ''))}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={20}
        placeholder="e.g. riya.reads"
        autoFocus={autoFocus}
        aria-describedby="username-status"
      />
      <p id="username-status" className="acct-status" data-state={status.state} role="status">
        {status.message}
      </p>
    </div>
  );
};

export default UsernameField;
