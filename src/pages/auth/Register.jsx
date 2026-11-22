import { useEffect, useRef } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { registerSchema } from '../../validation/authSchema';
import { useRegister } from '../../api/auth';
import { geoApi } from '../../api/geo';
import { useGeolocation } from '../../hooks/useGeolocation';
import { DEFAULT_LOCATION } from '../../utils/constants';
import TextInput from '../../components/inputs/TextInput';
import LocationPicker from '../../components/inputs/LocationPicker';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import AuthShell from './AuthShell';

const Register = () => {
  const navigate = useNavigate();
  const { token } = useSelector((s) => s.auth);
  const register = useRegister();
  const geolocation = useGeolocation();
  const autoLocatedRef = useRef(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      username: '',
      location: DEFAULT_LOCATION,
    },
    mode: 'onChange',
  });

  useEffect(() => {
    if (token) navigate('/', { replace: true });
  }, [token, navigate]);

  // Auto-request browser geolocation on mount. The browser shows its own
  // permission prompt; on success we fill the pin + reverse-geocode for a
  // place name. On denial / unsupported, the picker stays on Delhi and the
  // user can drop a pin themselves.
  useEffect(() => {
    geolocation.request();
    toast(
      'Sharing your location helps us pin you on the globe. You can also drop a pin yourself.',
      { duration: 5000 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (autoLocatedRef.current) return;
    if (!geolocation.coords) return;
    autoLocatedRef.current = true;
    const { lng, lat } = geolocation.coords;
    setValue('location', { lng, lat, placeName: '' }, { shouldValidate: true, shouldDirty: true });
    geoApi
      .reverse(lng, lat)
      .then((res) => {
        if (res?.placeName) {
          setValue('location', { lng, lat, placeName: res.placeName }, { shouldValidate: true });
        }
      })
      .catch(() => {});
  }, [geolocation.coords, setValue]);

  const onSubmit = async (values) => {
    try {
      await register.mutateAsync({
        email: values.email,
        password: values.password,
        username: values.username,
        location: values.location,
      });
      // v2: no shade is required at signup (PRODUCT.md §3.6), so a new account
      // lands on the map. Shades get filled later, to unlock a people layer.
      navigate('/', { replace: true });
    } catch (_) {
      /* toast handled in hook */
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Pick a username and drop a pin where you are."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-periwinkle-600 hover:text-periwinkle-700 font-medium">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <TextInput
              {...field}
              type="email"
              label="Email"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
            />
          )}
        />
        <Controller
          name="username"
          control={control}
          render={({ field }) => (
            <TextInput
              {...field}
              label="Username"
              placeholder="3–20 chars, letters, numbers, underscore"
              autoComplete="username"
              error={errors.username}
            />
          )}
        />
        <Controller
          name="password"
          control={control}
          render={({ field }) => (
            <TextInput
              {...field}
              type="password"
              label="Password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              error={errors.password}
            />
          )}
        />
        <Controller
          name="confirmPassword"
          control={control}
          render={({ field }) => (
            <TextInput
              {...field}
              type="password"
              label="Confirm password"
              placeholder="Type it again"
              autoComplete="new-password"
              error={errors.confirmPassword}
            />
          )}
        />
        <Controller
          name="location"
          control={control}
          render={({ field }) => (
            <LocationPicker
              value={field.value}
              onChange={field.onChange}
              label="Where are you"
              error={errors.location?.placeName || errors.location}
              onLocateRequest={geolocation.request}
            />
          )}
        />
        <PrimaryButton type="submit" className="w-full" disabled={!isValid || register.isPending}>
          {register.isPending ? 'Creating your account…' : 'Create account'}
        </PrimaryButton>
      </form>
    </AuthShell>
  );
};

export default Register;
