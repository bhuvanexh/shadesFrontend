import clsx from 'clsx';
import TextInput from './TextInput';

const GRANULARITIES = ['country', 'state', 'city', 'locality', 'exact'];

const LocationInput = ({ value, onChange, label = 'Location', error, className }) => {
  const query = value?.query ?? '';
  const granularity = value?.granularity ?? 'city';
  const errorMessage = typeof error === 'string' ? error : error?.message;

  const update = (patch) => onChange?.({ query, granularity, ...value, ...patch });

  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      {label && (
        <span className="text-xs uppercase tracking-wider text-slate-400">{label}</span>
      )}
      <TextInput
        value={query}
        onChange={(e) => update({ query: e.target.value })}
        placeholder="e.g. Bandra, Mumbai"
      />
      <div className="flex flex-wrap gap-1.5 mt-1">
        {GRANULARITIES.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => update({ granularity: g })}
            className={clsx(
              'pill capitalize',
              granularity === g
                ? 'bg-periwinkle-400 text-white'
                : 'hover:bg-cream-200',
            )}
          >
            {g}
          </button>
        ))}
      </div>
      {errorMessage && <span className="text-xs text-error">{errorMessage}</span>}
    </div>
  );
};

export default LocationInput;
