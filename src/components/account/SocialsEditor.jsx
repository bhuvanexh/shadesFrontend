import { useMemo, useState } from 'react';
import TextInput from '../inputs/TextInput';
import PrimaryButton from '../buttons/PrimaryButton';
import { SOCIALS } from '../../constants/profile';
import { normalizeSocial, socialError } from '../../utils/profileRules';

/**
 * Socials (spec §4.4): visible only to accepted fist-bump connections. Handles may be pasted as
 * @name or as a profile URL; they are normalised to the bare handle on save.
 */
const SocialsEditor = ({ initial = {}, onSave, saving }) => {
  const [values, setValues] = useState(() =>
    Object.fromEntries(SOCIALS.map(({ key }) => [key, initial?.[key] || ''])),
  );
  const errors = useMemo(
    () => Object.fromEntries(SOCIALS.map(({ key }) => [key, socialError(key, values[key])])),
    [values],
  );
  const invalid = Object.values(errors).some(Boolean);

  return (
    <form
      className="space-y-3"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (invalid) return;
        onSave(
          Object.fromEntries(SOCIALS.map(({ key }) => [key, normalizeSocial(key, values[key])])),
        );
      }}
    >
      {SOCIALS.map((def) => (
        <TextInput
          key={def.key}
          name={`social-${def.key}`}
          label={def.label}
          placeholder={def.placeholder}
          value={values[def.key]}
          onChange={(e) => setValues((v) => ({ ...v, [def.key]: e.target.value }))}
          error={errors[def.key]}
          hint={
            def.host ? `${def.host}${normalizeSocial(def.key, values[def.key]) || '…'}` : undefined
          }
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode={def.kind === 'url' ? 'url' : 'text'}
        />
      ))}
      <PrimaryButton type="submit" className="w-full" disabled={invalid || saving}>
        {saving ? 'Saving…' : 'Save socials'}
      </PrimaryButton>
    </form>
  );
};

export default SocialsEditor;
