import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { cinemaSchema } from '../../validation/shadeSchemas/cinemaSchema';
import TagInput from '../../components/inputs/TagInput';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

// TMDb's canonical 19-genre vocabulary. The Letterboxd worker enriches each
// film via TMDb and pre-populates this field — keeping the manual and
// auto-populated values inside the same vocabulary so embeddings stay coherent.
export const TMDB_MOVIE_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Mystery',
  'Romance',
  'Science Fiction',
  'TV Movie',
  'Thriller',
  'War',
  'Western',
];

const CinemaFillForm = ({ defaultValues, onSubmit, loading, submitLabel = 'Unlock Cinema' }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(cinemaSchema),
    defaultValues: defaultValues || { films: [], directors: [], genres: [], line: '' },
    mode: 'onChange',
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Controller
        name="films"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Top films"
            placeholder="Add a film and press Enter"
            error={errors.films}
          />
        )}
      />
      <Controller
        name="directors"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Favourite directors (optional)"
            placeholder="Optional"
            error={errors.directors}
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
            label="Favourite genres"
            options={TMDB_MOVIE_GENRES}
            error={errors.genres}
          />
        )}
      />
      <Controller
        name="line"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value || ''}
            onChange={field.onChange}
            label="What cinema means to you"
            placeholder="A window into other lives"
            maxLength={200}
            error={errors.line}
          />
        )}
      />
      <PrimaryButton type="submit" className="w-full" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </PrimaryButton>
    </form>
  );
};

export default CinemaFillForm;
