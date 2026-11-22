import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { updateMeSchema } from '../../../validation/userSchema';
import { SOCIAL_PLATFORMS, handleHintHost } from '../../../utils/socialUrls';
import TextInput from '../../../components/inputs/TextInput';
import PrimaryButton from '../../../components/buttons/PrimaryButton';

// Stacked editor — one input per platform. The leading `@` is stripped client-
// side on submit (the backend strips defensively too via normalizeSocialHandles).
const SocialHandlesEditor = ({ defaultHandles, onSave, loading }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isValid },
  } = useForm({
    resolver: yupResolver(updateMeSchema),
    defaultValues: {
      socialHandles: SOCIAL_PLATFORMS.reduce(
        (acc, p) => ({ ...acc, [p.id]: defaultHandles?.[p.id] || '' }),
        {},
      ),
    },
    mode: 'onChange',
  });

  return (
    <form
      onSubmit={handleSubmit((data) => {
        const cleaned = {};
        for (const p of SOCIAL_PLATFORMS) {
          const raw = data.socialHandles?.[p.id] || '';
          cleaned[p.id] = p.id === 'website' ? raw.trim() : raw.trim().replace(/^@+/, '');
        }
        onSave?.({ socialHandles: cleaned });
      })}
      className="space-y-3"
    >
      {SOCIAL_PLATFORMS.map((p) => {
        const hint = handleHintHost[p.id];
        return (
          <div key={p.id} className="space-y-1">
            <TextInput
              {...register(`socialHandles.${p.id}`)}
              label={p.label}
              placeholder={p.placeholder}
              error={errors.socialHandles?.[p.id]}
            />
            {hint && (
              <span className="block text-[11px] text-slate-400">
                {hint}
                <i className="not-italic">yourhandle</i>
              </span>
            )}
          </div>
        );
      })}
      <PrimaryButton type="submit" disabled={!isDirty || !isValid || loading} className="w-full">
        {loading ? 'Saving…' : 'Save social handles'}
      </PrimaryButton>
    </form>
  );
};

export default SocialHandlesEditor;
