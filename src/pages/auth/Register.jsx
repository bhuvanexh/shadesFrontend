import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { registerSchema } from '../../validation/authSchema';
import { useRegister } from '../../api/auth';
import TextInput from '../../components/inputs/TextInput';
import LocationInput from '../../components/inputs/LocationInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import AuthShell from './AuthShell';

const Register = () => {
  const navigate = useNavigate();
  const { token } = useSelector((s) => s.auth);
  const register = useRegister();

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      username: '',
      location: { query: '', granularity: 'city' },
    },
    mode: 'onChange',
  });

  useEffect(() => {
    if (token) navigate('/onboarding', { replace: true });
  }, [token, navigate]);

  const onSubmit = async (values) => {
    try {
      await register.mutateAsync({
        email: values.email,
        password: values.password,
        username: values.username,
        locationQuery: values.location.query,
        locationGranularity: values.location.granularity,
      });
      navigate('/onboarding', { replace: true });
    } catch (_) {
      /* toast handled in hook */
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Pick a username and tell us roughly where you are."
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
            <LocationInput
              value={field.value}
              onChange={field.onChange}
              label="Where are you"
              error={errors.location?.query || errors.location}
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
