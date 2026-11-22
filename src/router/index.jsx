import { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate, useParams } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import OnboardingGate from './OnboardingGate';
import Loader from '../components/feedback/Loader';
import AdminRoute from './AdminRoute';
import MapShell from '../shell/MapShell';

// One persistent map for the whole app (spec §7.1). MapShell is the root layout: it owns the
// single Mapbox instance and renders every route below as a panel over the map, so moving
// between routes never recreates the map. Browsing needs no account; account pages are guarded
// per route. /admin is the one separate page (allowed by spec §7.1).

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

const UnlockRedirect = () => {
  const { shadeId } = useParams();
  return <Navigate to={`/shades/${shadeId}/edit`} replace />;
};

const panelFallback = (
  <div className="py-10 flex justify-center">
    <Loader />
  </div>
);
const lazyPanel = (Component) => (
  <Suspense fallback={panelFallback}>
    <Component />
  </Suspense>
);
const signedIn = (Component) => <ProtectedRoute>{lazyPanel(Component)}</ProtectedRoute>;

export const router = createBrowserRouter([
  {
    path: '/admin',
    element: (
      <AdminRoute>
        <Suspense fallback={panelFallback}>
          <Admin />
        </Suspense>
      </AdminRoute>
    ),
  },
  {
    path: '/',
    element: <MapShell />,
    children: [
      { path: 'login', element: lazyPanel(Login) },
      // v3: one sign-in sheet for Google and guests (spec §4.3). Old links still work.
      { path: 'register', element: <Navigate to="/login" replace /> },
      {
        path: 'onboarding',
        element: (
          <ProtectedRoute>
            <OnboardingGate inverse>{lazyPanel(Onboarding)}</OnboardingGate>
          </ProtectedRoute>
        ),
      },
      { path: 'me', element: signedIn(Me) },
      { path: 'me/settings', element: signedIn(Settings) },
      { path: 'saved', element: signedIn(SavedEvents) },
      { path: 'shades/:shadeId/edit', element: signedIn(ShadeEditor) },
      // v2 links: filling and editing are one editor now.
      { path: 'shades/:shadeId/unlock', element: <UnlockRedirect /> },
      { path: 'u/:username', element: signedIn(PublicProfile) },
      { path: 'connections', element: signedIn(Connections) },
      { path: 'conversations', element: signedIn(Conversations) },
      { path: 'conversations/:id', element: signedIn(Conversation) },
      // The v2 people page is gone; people are a mode of the one map (spec §7.1).
      { path: 'people', element: <Navigate to="/" replace /> },
      // v1's globe lived at /world.
      { path: 'world', element: <Navigate to="/" replace /> },
      // Parked: AI Match (src/pages/matching) has no route. See docs/v3/DECISIONS.md.
      // Unknown URL → the map. Nothing here requires an account.
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
