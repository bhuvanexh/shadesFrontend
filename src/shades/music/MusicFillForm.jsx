import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { musicSchema } from '../../validation/shadeSchemas/musicSchema';
import TagInput from '../../components/inputs/TagInput';
import AutocompleteInput from '../../components/inputs/AutocompleteInput';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const MUSIC_GENRES = [
  'indie',
  'indie folk',
  'indie rock',
  'rock',
  'alt rock',
  'pop',
  'hip-hop',
  'r&b',
  'soul',
  'electronic',
  'house',
  'techno',
  'ambient',
  'jazz',
  'classical',
  'folk',
  'punk',
  'metal',
  'shoegaze',
  'dream pop',
  'lo-fi',
  'bedroom pop',
];

const MusicFillForm = ({ defaultValues, onSubmit, loading, submitLabel = 'Unlock Music' }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(musicSchema),
    defaultValues: defaultValues || { artists: [], songs: [], genres: [], moodDescription: '' },
    mode: 'onChange',
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Controller
        name="artists"
        control={control}
        render={({ field }) => (
          <AutocompleteInput
            value={field.value || []}
            onChange={field.onChange}
            label="Top artists"
            placeholder="Start typing an artist…"
            source="spotify-artists"
            id="artists"
            name="artists"
            error={errors.artists}
          />
        )}
      />
      <Controller
        name="genres"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Genres"
            options={MUSIC_GENRES}
            placeholder="Pick or type a genre"
            error={errors.genres}
          />
        )}
      />
      <Controller
        name="songs"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Favourite songs (optional)"
            placeholder="Optional"
            maxTags={20}
            error={errors.songs}
          />
        )}
      />
      <Controller
        name="moodDescription"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value || ''}
            onChange={field.onChange}
            label="In one line, what is your music about"
            placeholder="Late-night drives with the window cracked"
            maxLength={200}
            error={errors.moodDescription}
          />
        )}
      />
      <PrimaryButton type="submit" className="w-full" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </PrimaryButton>
    </form>
  );
};

export default MusicFillForm;
