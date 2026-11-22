import { useState } from 'react';
import TextInput from '../inputs/TextInput';
import { PRONOUN_PRESETS, PRONOUNS_MAX } from '../../constants/profile';
import { pronounsError } from '../../utils/profileRules';

/** Optional pronouns (spec §4.4): presets as chips, or a short custom value. */
const PronounsPicker = ({ value, onChange }) => {
  const isPreset = PRONOUN_PRESETS.includes(value);
  const [custom, setCustom] = useState(!isPreset && Boolean(value));
  const error = custom ? pronounsError(value) : null;

  return (
    <div className="space-y-3">
      <div className="acct-chips" role="group" aria-label="Pronouns">
        {PRONOUN_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="acct-chip"
            aria-pressed={!custom && value === preset}
            onClick={() => {
              setCustom(false);
              onChange(value === preset ? '' : preset);
            }}
          >
            {preset}
          </button>
        ))}
        <button
          type="button"
          className="acct-chip"
          aria-pressed={custom}
          onClick={() => {
            setCustom(true);
            if (isPreset) onChange('');
          }}
        >
          Something else
        </button>
      </div>
      {custom && (
        <TextInput
          name="pronouns"
          label="Your pronouns"
          value={value || ''}
          maxLength={PRONOUNS_MAX}
          placeholder="e.g. she/they"
          onChange={(e) => onChange(e.target.value)}
          error={error}
          autoFocus
        />
      )}
    </div>
  );
};

export default PronounsPicker;
