import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const schema = yup.object({
  url: yup
    .string()
    .trim()
    .min(2, 'Paste your Goodreads user id or RSS URL')
    .required('Goodreads user id or RSS URL is required'),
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
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Controller
        name="url"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value}
            onChange={field.onChange}
            label="Goodreads user id or RSS URL"
            placeholder="e.g. 12345678 or https://www.goodreads.com/review/list_rss/12345678"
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
