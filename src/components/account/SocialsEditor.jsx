import { useMemo, useState } from 'react';
import PrimaryButton from '../buttons/PrimaryButton';
import SocialIcon from './SocialIcon';
import { SOCIALS } from '../../constants/profile';
import { normalizeSocial, socialError, socialIcon } from '../../utils/profileRules';
import './account.css';

const PRIMARY = SOCIALS.filter((def) => def.primary);
const MORE = SOCIALS.filter((def) => !def.primary);

/** One input with its platform icon inside it. No label or hint text: the placeholder is the example. */
const SocialField = ({ def, value, error, onChange, autoFocus }) => {
  const id = `social-${def.key}`;
  return (
    <div>
      <div className="acct-social-field">
        <SocialIcon name={socialIcon(def.key, value)} className="acct-social-icon" />
        <input
          id={id}
          name={id}
          className="input-soft acct-social-input"
          aria-label={def.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          data-invalid={Boolean(error)}
          placeholder={def.placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode={def.kind === 'url' ? 'url' : 'text'}
          autoFocus={autoFocus}
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="acct-social-error">
          {error}
        </p>
      )}
    </div>
  );
};

/**
 * Socials (spec §4.4): visible only to accepted fist-bump connections. Built to stay short, so it
 * never needs scrolling: Instagram, a music link (Spotify or Apple Music) and Letterboxd are always
 * shown, and the rest sit behind icons (one extra input opens at a time). Handles are usernames;
 * a pasted @name or profile URL is still accepted and reduced to the bare username on save.
 */
const SocialsEditor = ({ initial = {}, onSave, saving }) => {
  const [values, setValues] = useState(() =>
    Object.fromEntries(SOCIALS.map(({ key }) => [key, initial?.[key] || ''])),
  );
  const [open, setOpen] = useState(null); // the extra platform whose input is showing
  const errors = useMemo(
    () => Object.fromEntries(SOCIALS.map(({ key }) => [key, socialError(key, values[key])])),
    [values],
  );
  const invalid = Object.values(errors).some(Boolean);
  const set = (key) => (value) => setValues((v) => ({ ...v, [key]: value }));
  const openDef = MORE.find((def) => def.key === open);

  return (
    <form
      className="space-y-2"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (invalid) return;
        onSave(
          Object.fromEntries(SOCIALS.map(({ key }) => [key, normalizeSocial(key, values[key])])),
        );
      }}
    >
      {PRIMARY.map((def) => (
        <SocialField
          key={def.key}
          def={def}
          value={values[def.key]}
          error={errors[def.key]}
          onChange={set(def.key)}
        />
      ))}

      <div className="acct-social-more" role="group" aria-label="More socials">
        <span className="acct-social-more-label" aria-hidden="true">
          More
        </span>
        {MORE.map((def) => (
          <button
            key={def.key}
            type="button"
            className="acct-social-toggle"
            aria-pressed={open === def.key}
            aria-label={def.label}
            title={def.label}
            data-filled={Boolean(values[def.key].trim())}
            data-invalid={Boolean(errors[def.key])}
            onClick={() => setOpen((current) => (current === def.key ? null : def.key))}
          >
            <SocialIcon name={def.icon} className="w-5 h-5" />
          </button>
        ))}
      </div>
      {openDef && (
        <SocialField
          key={openDef.key}
          def={openDef}
          value={values[openDef.key]}
          error={errors[openDef.key]}
          onChange={set(openDef.key)}
          autoFocus
        />
      )}

      {/* A bad value in an extra that was then collapsed must not leave Save disabled silently. */}
      {MORE.filter((def) => errors[def.key] && def.key !== open).map((def) => (
        <p key={def.key} className="acct-social-error" role="alert">
          {def.label}: {errors[def.key]}
        </p>
      ))}

      <PrimaryButton type="submit" className="btn-sm" disabled={invalid || saving}>
        {saving ? 'Saving…' : 'Save socials'}
      </PrimaryButton>
    </form>
  );
};

export default SocialsEditor;
