import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

// Books still takes a URL — Goodreads' RSS path embeds a numeric user id we
// can't infer from a handle. The form emits `{ value: <url> }`; the page
// wraps it into the per-shade body field (books → `url`).
const schema = yup.object({
  url: yup
    .string()
    .trim()
    .url('Paste the full Goodreads RSS URL')
    .required('Goodreads RSS URL is required'),
});

const BooksLinkInput = ({ onSubmit, loading }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { url: '' },
    mode: 'onChange',
  });

  return (
    <form
      onSubmit={handleSubmit(({ url }) => onSubmit?.({ value: url.trim() }))}
      className="space-y-4"
    >
      <Controller
        name="url"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value}
            onChange={field.onChange}
            label="Goodreads RSS URL"
            placeholder="https://www.goodreads.com/review/list_rss/12345678"
            error={errors.url}
          />
        )}
      />
      <p className="text-xs text-slate-400">
        Goodreads RSS is best-effort. If the feed fails, fall back to manual.
      </p>
      <PrimaryButton type="submit" className="w-full" disabled={!isValid || loading}>
        {loading ? 'Sending…' : 'Pull from Goodreads'}
      </PrimaryButton>
    </form>
  );
};

export default BooksLinkInput;
