import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const schema = yup.object({
  url: yup
    .string()
    .trim()
    .min(2, 'Username is too short')
    .max(60, 'Username is too long')
    .required('Letterboxd username is required'),
});

const CinemaLinkInput = ({ onSubmit, loading }) => {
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
            label="Letterboxd username"
            placeholder="e.g. davidehrlich"
            error={errors.url}
          />
        )}
      />
      <p className="text-xs text-slate-400">
        We will read your public RSS feed and pull films you rated 4 stars or higher.
      </p>
      <PrimaryButton type="submit" className="w-full" disabled={!isValid || loading}>
        {loading ? 'Sending…' : 'Pull from Letterboxd'}
      </PrimaryButton>
    </form>
  );
};

export default CinemaLinkInput;
