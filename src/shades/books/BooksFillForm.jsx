import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { booksSchema } from '../../validation/shadeSchemas/booksSchema';
import TagInput from '../../components/inputs/TagInput';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const BOOK_GENRES = [
  'literary fiction',
  'sci-fi',
  'fantasy',
  'mystery',
  'romance',
  'biography',
  'memoir',
  'essays',
  'poetry',
  'philosophy',
  'history',
  'science',
  'classics',
  'graphic novels',
  'short stories',
];

const BooksFillForm = ({ defaultValues, onSubmit, loading, submitLabel = 'Unlock Books' }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(booksSchema),
    defaultValues: defaultValues || { books: [], authors: [], genres: [], currentlyReading: '' },
    mode: 'onChange',
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Controller
        name="books"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Top books"
            placeholder="Add a title and press Enter"
            error={errors.books}
          />
        )}
      />
      <Controller
        name="authors"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Favourite authors (optional)"
            error={errors.authors}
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
            options={BOOK_GENRES}
            error={errors.genres}
          />
        )}
      />
      <Controller
        name="currentlyReading"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value || ''}
            onChange={field.onChange}
            label="Currently reading"
            placeholder="Optional"
            maxLength={200}
            error={errors.currentlyReading}
          />
        )}
      />
      <PrimaryButton type="submit" className="w-full" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </PrimaryButton>
    </form>
  );
};

export default BooksFillForm;
