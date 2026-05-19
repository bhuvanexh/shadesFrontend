import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { changePasswordSchema } from '../../validation/authSchema';
import { useChangePassword } from '../../api/auth';
import { useMe, useUpdateLocation, useDeleteMe } from '../../api/users';
import TextInput from '../../components/inputs/TextInput';
import LocationInput from '../../components/inputs/LocationInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import CoralButton from '../../components/buttons/CoralButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';

const PasswordForm = () => {
  const change = useChangePassword();
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(changePasswordSchema),
    defaultValues: { oldPassword: '', newPassword: '' },
    mode: 'onChange',
  });

  return (
    <form
      onSubmit={handleSubmit(async (data) => {
        await change.mutateAsync(data).catch(() => {});
        reset();
      })}
      className="space-y-3"
    >
      <Controller
        name="oldPassword"
        control={control}
        render={({ field }) => (
          <TextInput
            {...field}
            type="password"
            label="Current password"
            autoComplete="current-password"
            error={errors.oldPassword}
          />
        )}
      />
      <Controller
        name="newPassword"
        control={control}
        render={({ field }) => (
          <TextInput
            {...field}
            type="password"
            label="New password"
            autoComplete="new-password"
            error={errors.newPassword}
          />
        )}
      />
      <PrimaryButton type="submit" disabled={!isValid || change.isPending} className="w-full">
        {change.isPending ? 'Updating…' : 'Update password'}
      </PrimaryButton>
    </form>
  );
};

const LocationForm = ({ me }) => {
  const update = useUpdateLocation();
  const [value, setValue] = useState({
    query: me?.locationLabel || '',
    granularity: me?.locationGranularity || 'city',
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!value?.query || value.query.length < 2) return;
        update.mutate({ locationQuery: value.query, locationGranularity: value.granularity });
      }}
      className="space-y-3"
    >
      <LocationInput value={value} onChange={setValue} label="Where are you" />
      <PrimaryButton
        type="submit"
        disabled={!value?.query || value.query.length < 2 || update.isPending}
        className="w-full"
      >
        {update.isPending ? 'Updating…' : 'Update location'}
      </PrimaryButton>
    </form>
  );
};

const Settings = () => {
  const navigate = useNavigate();
  const { data: me } = useMe();
  const deleteMe = useDeleteMe();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="max-w-xl mx-auto pt-24 pb-12 px-4 space-y-6">
      <SecondaryButton onClick={() => navigate('/me')} className="text-xs">
        ← Back to your profile
      </SecondaryButton>
      <h1 className="text-2xl font-semibold text-slate-800">Settings</h1>

      <section className="card-soft space-y-3">
        <h2 className="text-base font-semibold text-slate-800">Change password</h2>
        <PasswordForm />
      </section>

      <section className="card-soft space-y-3">
        <h2 className="text-base font-semibold text-slate-800">Update location</h2>
        <p className="text-sm text-slate-600">
          We will re-geocode and recompute your H3 cells. Clusters refresh shortly after.
        </p>
        <LocationForm me={me} />
      </section>

      <section className="card-soft space-y-3">
        <h2 className="text-base font-semibold text-error">Delete account</h2>
        <p className="text-sm text-slate-600">
          Hard delete. Removes you, your shades, connections, and conversations.
        </p>
        <CoralButton onClick={() => setConfirmDelete(true)}>Delete my account</CoralButton>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        destructive
        title="Delete your account"
        description="This is permanent. We cannot recover your shades, conversations, or connections."
        confirmLabel="Delete"
        loading={deleteMe.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteMe.mutateAsync().catch(() => {});
          navigate('/login', { replace: true });
        }}
      />
    </div>
  );
};

export default Settings;
