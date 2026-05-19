import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { cinemaSchema } from '../../validation/shadeSchemas/cinemaSchema';
import TagInput from '../../components/inputs/TagInput';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const CINEMA_GENRES = [
  'drama', 'comedy', 'romance', 'thriller', 'horror', 'sci-fi',
  'fantasy', 'documentary', 'animation', 'noir', 'arthouse',
  'mumblecore', 'coming-of-age', 'musical', 'historical',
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
            options={CINEMA_GENRES}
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
      <PrimaryButton type="submit" className="w-full" disabled={!isValid || loading}>
        {loading ? 'Saving…' : submitLabel}
      </PrimaryButton>
    </form>
  );
};

export default CinemaFillForm;
