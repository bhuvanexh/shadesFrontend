import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { changePasswordSchema } from '../../validation/authSchema';
import { useChangePassword } from '../../api/auth';
import { useMe, useUpdateLocation, useDeleteMe } from '../../api/users';
import { useGeolocation } from '../../hooks/useGeolocation';
import { geoApi } from '../../api/geo';
import { DEFAULT_LOCATION } from '../../utils/constants';
import TextInput from '../../components/inputs/TextInput';
import LocationPicker from '../../components/inputs/LocationPicker';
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

// Pre-fill with the user's current pin so they can refine without re-doing
// from scratch. Coordinates live on `me.location.coordinates` as [lng, lat].
const buildInitialFromMe = (me) => {
  const coords = me?.location?.coordinates;
  if (Array.isArray(coords) && coords.length === 2 && coords.every(Number.isFinite)) {
    return { lng: coords[0], lat: coords[1], placeName: me?.locationPlaceName || '' };
  }
  return DEFAULT_LOCATION;
};

const LocationForm = ({ me }) => {
  const update = useUpdateLocation();
  const geolocation = useGeolocation();
  const [value, setValue] = useState(() => buildInitialFromMe(me));

  // If `me` arrives after the form mounts (slow profile fetch), sync once.
  useEffect(() => {
    if (me?.location?.coordinates && !value?.placeName && me.locationPlaceName) {
      setValue(buildInitialFromMe(me));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.locationPlaceName]);

  useEffect(() => {
    if (!geolocation.coords) return;
    const { lng, lat } = geolocation.coords;
    setValue({ lng, lat, placeName: '' });
    geoApi.reverse(lng, lat)
      .then((res) => res?.placeName && setValue({ lng, lat, placeName: res.placeName }))
      .catch(() => {});
  }, [geolocation.coords]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!value?.lng || !value?.lat) return;
        update.mutate({ lng: value.lng, lat: value.lat, placeName: value.placeName });
      }}
      className="space-y-3"
    >
      <LocationPicker
        value={value}
        onChange={setValue}
        label="Drop a new pin"
        onLocateRequest={geolocation.request}
      />
      <PrimaryButton
        type="submit"
        disabled={!value?.lng || !value?.lat || update.isPending}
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
          Drag the pin or search for a place. We re-compute your H3 cells so clusters refresh shortly after.
        </p>
        {me && <LocationForm me={me} />}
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
