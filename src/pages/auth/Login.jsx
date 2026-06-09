import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { loginSchema } from '../../validation/authSchema';
import { useLogin } from '../../api/auth';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import AuthShell from './AuthShell';

const Login = () => {
  const navigate = useNavigate();
  const { token } = useSelector((s) => s.auth);
  const login = useLogin();

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onChange',
  });

  // If the user is already authenticated (e.g. hard-refreshed on /login with a
  // persisted token), skip straight to the globe. OnboardingGate will intercept
  // and send them to /onboarding if they haven't filled a shade yet.
  useEffect(() => {
    if (token) navigate('/world', { replace: true });
  }, [token, navigate]);

  const onSubmit = async (values) => {
    try {
      await login.mutateAsync(values);
      // Navigate directly to /world — no two-hop via '/' index route.
      // OnboardingGate handles the /onboarding redirect if no shades are unlocked.
      navigate('/world', { replace: true });
    } catch (_) {
      /* toast handled in hook */
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see the world in your shade."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="text-periwinkle-600 hover:text-periwinkle-700 font-medium">
            Create an account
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
          name="password"
          control={control}
          render={({ field }) => (
            <TextInput
              {...field}
              type="password"
              label="Password"
              placeholder="••••••••"
              autoComplete="current-password"
              error={errors.password}
            />
          )}
        />
        <PrimaryButton type="submit" className="w-full" disabled={!isValid || login.isPending}>
          {login.isPending ? 'Signing in…' : 'Sign in'}
        </PrimaryButton>
      </form>
    </AuthShell>
  );
};

export default Login;
