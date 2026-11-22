import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { loginSchema } from '../../validation/authSchema';
import { useLogin } from '../../api/auth';
import TextInput from '../../components/inputs/TextInput';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import AuthShell from './AuthShell';

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { token } = useSelector((s) => s.auth);
  const login = useLogin();

  // Where to land after signing in. An interrupted action ("I'm in", "See people")
  // sends ?next=, so the user resumes instead of losing their place.
  // Only same-origin paths are honoured — an absolute URL here would be an open
  // redirect straight out of the app.
  const nextParam = searchParams.get('next');
  const next =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/';

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onChange',
  });

  // Already authenticated (e.g. hard-refreshed on /login with a persisted token)?
  // Go straight where they were headed.
  useEffect(() => {
    if (token) navigate(next, { replace: true });
  }, [token, navigate, next]);

  const onSubmit = async (values) => {
    try {
      await login.mutateAsync(values);
      // Navigate to a concrete route, never '/' expecting an index redirect to
      // resolve — that two-hop path had a window where a guard fired before Redux
      // hydration finished (SESSION_CONTEXT.md §2.2). In v2 '/' IS the map, so
      // this is a real destination rather than a hop.
      navigate(next, { replace: true });
    } catch (_) {
      /* toast handled in hook */
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to save plans and find your people."
      footer={
        <>
          New here?{' '}
          <Link
            to="/register"
            className="text-periwinkle-600 hover:text-periwinkle-700 font-medium"
          >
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
