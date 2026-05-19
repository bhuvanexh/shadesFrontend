import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const schema = yup.object({
  url: yup
    .string()
    .trim()
    .url('Paste a Spotify playlist URL')
    .matches(/open\.spotify\.com\/playlist\//, 'That does not look like a Spotify playlist URL')
    .required('Paste a Spotify playlist URL'),
});

const MusicLinkInput = ({ onSubmit, loading }) => {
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
            label="Spotify playlist URL"
            placeholder="https://open.spotify.com/playlist/..."
            error={errors.url}
          />
        )}
      />
      <p className="text-xs text-slate-400">
        Make the playlist public so we can read it. We never see your account.
      </p>
      <PrimaryButton type="submit" className="w-full" disabled={!isValid || loading}>
        {loading ? 'Sending…' : 'Drop the link'}
      </PrimaryButton>
    </form>
  );
};

export default MusicLinkInput;
