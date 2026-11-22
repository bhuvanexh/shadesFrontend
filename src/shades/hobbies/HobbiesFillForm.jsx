import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { hobbiesSchema } from '../../validation/shadeSchemas/hobbiesSchema';
import TagInput from '../../components/inputs/TagInput';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';

const HOBBY_SUGGESTIONS = [
  'reading',
  'cooking',
  'hiking',
  'climbing',
  'surfing',
  'cycling',
  'photography',
  'painting',
  'pottery',
  'gardening',
  'birding',
  'running',
  'yoga',
  'chess',
  'film photography',
  'travel writing',
];

const HobbiesFillForm = ({ defaultValues, onSubmit, loading, submitLabel = 'Unlock Hobbies' }) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(hobbiesSchema),
    defaultValues: defaultValues || {
      hobbies: [],
      placesVisited: [],
      bucketList: [],
      oneLiner: '',
    },
    mode: 'onChange',
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <Controller
        name="hobbies"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Hobbies"
            options={HOBBY_SUGGESTIONS}
            placeholder="Pick or type one"
            error={errors.hobbies}
          />
        )}
      />
      <Controller
        name="placesVisited"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Places visited (optional)"
            placeholder="Add a city or country and press Enter"
            error={errors.placesVisited}
          />
        )}
      />
      <Controller
        name="bucketList"
        control={control}
        render={({ field }) => (
          <TagInput
            value={field.value || []}
            onChange={field.onChange}
            label="Bucket list (optional)"
            placeholder="Optional"
            error={errors.bucketList}
          />
        )}
      />
      <Controller
        name="oneLiner"
        control={control}
        render={({ field }) => (
          <TextInput
            value={field.value || ''}
            onChange={field.onChange}
            label="One-liner"
            placeholder="A weekend feels like a fresh start"
            maxLength={200}
            error={errors.oneLiner}
          />
        )}
      />
      <PrimaryButton type="submit" className="w-full" disabled={loading}>
        {loading ? 'Saving…' : submitLabel}
      </PrimaryButton>
    </form>
  );
};

export default HobbiesFillForm;
