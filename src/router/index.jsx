import { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate, useParams } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import OnboardingGate from './OnboardingGate';
import MainLayout from '../components/layout/MainLayout';
import Loader from '../components/feedback/Loader';
import AdminRoute from './AdminRoute';

// The map is the home page and it is PUBLIC — browsing events never requires login
// (PRODUCT.md §3.1). It sits outside both ProtectedRoute and OnboardingGate.
const Home = lazy(() => import('../pages/home/index.jsx'));

const Login = lazy(() => import('../pages/auth/Login.jsx'));
const Onboarding = lazy(() => import('../pages/onboarding/index.jsx'));
const Me = lazy(() => import('../pages/me/index.jsx'));
const Settings = lazy(() => import('../pages/me/Settings.jsx'));
const ShadeEditor = lazy(() => import('../pages/shades/ShadeEditor.jsx'));
const PublicProfile = lazy(() => import('../pages/profile/PublicProfile.jsx'));
const Connections = lazy(() => import('../pages/connections/index.jsx'));
const Conversations = lazy(() => import('../pages/conversations/index.jsx'));
const Conversation = lazy(() => import('../pages/conversations/Conversation.jsx'));
const Admin = lazy(() => import('../pages/admin/index.jsx'));
const SavedEvents = lazy(() => import('../pages/events/Saved.jsx'));
const PeopleGlobe = lazy(() => import('../pages/people/index.jsx'));

const UnlockRedirect = () => {
  const { shadeId } = useParams();
  return <Navigate to={`/shades/${shadeId}/edit`} replace />;
};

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
  // ── Public ──────────────────────────────────────────────────────────────
  { path: '/', element: withSuspense(Home) },
  { path: '/login', element: withSuspense(Login) },
  // v3: one sign-in sheet for Google and guests (spec §4.3). Old links still work.
  { path: '/register', element: <Navigate to="/login" replace /> },
  { path: '/admin', element: <AdminRoute>{withSuspense(Admin)}</AdminRoute> },
  { path: '/saved', element: <ProtectedRoute>{withSuspense(SavedEvents)}</ProtectedRoute> },
  { path: '/people', element: <ProtectedRoute>{withSuspense(PeopleGlobe)}</ProtectedRoute> },

  // v1's globe lived at /world. Keep the URL working for anyone with a bookmark.
  { path: '/world', element: <Navigate to="/" replace /> },

  // ── Authenticated, outside the main layout ──────────────────────────────
  {
    path: '/onboarding',
    element: (
      <ProtectedRoute>
        <OnboardingGate inverse>{withSuspense(Onboarding)}</OnboardingGate>
      </ProtectedRoute>
    ),
  },

  // ── Authenticated, inside the main layout ───────────────────────────────
  // A pathless layout route: MainLayout renders for all of these without owning
  // '/' itself, which the public map now holds. OnboardingGate is deliberately
  // NOT here — v2 requires no shade to use the product.
  {
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'me', element: withSuspense(Me) },
      { path: 'me/settings', element: withSuspense(Settings) },
      { path: 'shades/:shadeId/edit', element: withSuspense(ShadeEditor) },
      // v2 links: filling and editing are one editor now.
      { path: 'shades/:shadeId/unlock', element: <UnlockRedirect /> },
      { path: 'u/:username', element: withSuspense(PublicProfile) },
      { path: 'connections', element: withSuspense(Connections) },
      { path: 'conversations', element: withSuspense(Conversations) },
      { path: 'conversations/:id', element: withSuspense(Conversation) },
      // Parked: AI Match (src/pages/matching) has no route. See docs/v3/DECISIONS.md.
    ],
  },

  // Unknown URL → the map, not the login form. Nothing here requires an account.
  { path: '*', element: <Navigate to="/" replace /> },
]);
