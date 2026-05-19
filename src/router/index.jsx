import { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import OnboardingGate from './OnboardingGate';
import MainLayout from '../components/layout/MainLayout';
import Loader from '../components/feedback/Loader';

const Login = lazy(() => import('../pages/auth/Login.jsx'));
const Register = lazy(() => import('../pages/auth/Register.jsx'));
const Onboarding = lazy(() => import('../pages/onboarding/index.jsx'));
const World = lazy(() => import('../pages/world/index.jsx'));
const Me = lazy(() => import('../pages/me/index.jsx'));
const Settings = lazy(() => import('../pages/me/Settings.jsx'));
const UnlockShade = lazy(() => import('../pages/shades/UnlockShade.jsx'));
const EditShade = lazy(() => import('../pages/shades/EditShade.jsx'));
const PublicProfile = lazy(() => import('../pages/profile/PublicProfile.jsx'));
const Connections = lazy(() => import('../pages/connections/index.jsx'));
const Conversations = lazy(() => import('../pages/conversations/index.jsx'));
const Conversation = lazy(() => import('../pages/conversations/Conversation.jsx'));
const Matching = lazy(() => import('../pages/matching/index.jsx'));

const withSuspense = (Component) => (
  <Suspense
    fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader />
      </div>
    }
  >
    <Component />
  </Suspense>
);

export const router = createBrowserRouter([
  { path: '/login', element: withSuspense(Login) },
  { path: '/register', element: withSuspense(Register) },

  {
    path: '/onboarding',
    element: (
      <ProtectedRoute>
        <OnboardingGate inverse>{withSuspense(Onboarding)}</OnboardingGate>
      </ProtectedRoute>
    ),
  },

  {
    path: '/',
    element: (
      <ProtectedRoute>
        <OnboardingGate>
          <MainLayout />
        </OnboardingGate>
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/world" replace /> },
      { path: 'world', element: withSuspense(World) },
      { path: 'me', element: withSuspense(Me) },
      { path: 'me/settings', element: withSuspense(Settings) },
      { path: 'shades/:shadeId/unlock', element: withSuspense(UnlockShade) },
      { path: 'shades/:shadeId/edit', element: withSuspense(EditShade) },
      { path: 'u/:username', element: withSuspense(PublicProfile) },
      { path: 'connections', element: withSuspense(Connections) },
      { path: 'conversations', element: withSuspense(Conversations) },
      { path: 'conversations/:id', element: withSuspense(Conversation) },
      { path: 'matching/:shadeId', element: withSuspense(Matching) },
    ],
  },

  { path: '*', element: <Navigate to="/login" replace /> },
]);
