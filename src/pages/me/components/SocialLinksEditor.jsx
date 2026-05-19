import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { updateMeSchema } from '../../../validation/userSchema';
import TextInput from '../../../components/inputs/TextInput';
import PrimaryButton from '../../../components/buttons/PrimaryButton';

const FIELDS = [
  { name: 'socialLinks.instagram', label: 'Instagram' },
  { name: 'socialLinks.twitter', label: 'Twitter' },
  { name: 'socialLinks.website', label: 'Website' },
  { name: 'socialLinks.other', label: 'Other' },
];

const SocialLinksEditor = ({ defaultLinks, onSave, loading }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isValid },
  } = useForm({
    resolver: yupResolver(updateMeSchema),
    defaultValues: {
      socialLinks: {
        instagram: defaultLinks?.instagram || '',
        twitter: defaultLinks?.twitter || '',
        website: defaultLinks?.website || '',
        other: defaultLinks?.other || '',
      },
    },
    mode: 'onChange',
  });

  return (
    <form
      onSubmit={handleSubmit((data) => onSave?.({ socialLinks: data.socialLinks }))}
      className="space-y-3"
    >
      {FIELDS.map(({ name, label }) => {
        const key = name.split('.')[1];
        return (
          <TextInput
            key={name}
            {...register(name)}
            type="url"
            label={label}
            placeholder="https://"
            error={errors.socialLinks?.[key]}
          />
        );
      })}
      <PrimaryButton type="submit" disabled={!isDirty || !isValid || loading} className="w-full">
        {loading ? 'Saving…' : 'Save social links'}
      </PrimaryButton>
    </form>
  );
};

export default SocialLinksEditor;
