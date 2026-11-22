import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

// Letterboxd usernames: 1–30 chars, letters/numbers/hyphens/underscores.
// The form emits `{ value: <username> }` — the page-level handler wraps it
// into the per-shade body field (cinema → `username`) based on the registry's
// `linkInputField`.
const schema = yup.object({
  username: yup
    .string()
    .trim()
    .matches(/^[a-zA-Z0-9_-]{1,30}$/, 'Username only — no URL or @')
    .required('Letterboxd username is required'),
});

const CinemaLinkInput = ({ onSubmit, loading }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { username: '' },
    mode: 'onChange',
  });

  return (
    <form
      onSubmit={handleSubmit(({ username }) => onSubmit?.({ value: username.trim() }))}
      className="space-y-4"
    >
      <Controller
        name="username"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value}
            onChange={field.onChange}
            label="Your Letterboxd username"
            placeholder="e.g. davidehrlich"
            error={errors.username}
          />
        )}
      />
      <p className="text-xs text-slate-400">
        We will pull your favorite films from your public diary. Username only — no URL needed.
        Genres are filled in from TMDb after the fetch.
      </p>
      <PrimaryButton type="submit" className="w-full" disabled={!isValid || loading}>
        {loading ? 'Sending…' : 'Pull from Letterboxd'}
      </PrimaryButton>
    </form>
  );
};

export default CinemaLinkInput;
