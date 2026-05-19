import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { moodSchema } from '../../validation/shadeSchemas/moodSchema';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const MoodFillForm = ({ defaultValues, onSubmit, loading, submitLabel = 'Unlock Mood' }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(moodSchema),
    defaultValues: defaultValues || { mood: '', description: '' },
    mode: 'onChange',
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Controller
        name="mood"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value || ''}
            onChange={field.onChange}
            label="Today's mood"
            placeholder="One word or short phrase"
            maxLength={50}
            error={errors.mood}
          />
        )}
      />
      <Controller
        name="description"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value || ''}
            onChange={field.onChange}
            label="Tell us more (optional)"
            placeholder="Optional"
            maxLength={200}
            error={errors.description}
          />
        )}
      />
      <PrimaryButton type="submit" className="w-full" disabled={!isValid || loading}>
        {loading ? 'Saving…' : submitLabel}
      </PrimaryButton>
    </form>
  );
};

export default MoodFillForm;
