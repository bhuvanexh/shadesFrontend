import { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate, useParams } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import PanelSkeleton from '../components/feedback/PanelSkeleton';
import AdminRoute from './AdminRoute';
import MapShell from '../shell/MapShell';

// One persistent map for the whole app (spec §7.1). MapShell is the root layout: it owns the
// single Mapbox instance and renders every route below as a panel over the map, so moving
// between routes never recreates the map. Browsing needs no account; account pages are guarded
// per route. /admin is the one separate page (allowed by spec §7.1).

const Login = lazy(() => import('../pages/auth/Login.jsx'));
const Onboarding = lazy(() => import('../pages/onboarding/index.jsx'));
const Welcome = lazy(() => import('../pages/onboarding/Welcome.jsx'));
const WelcomeEvents = lazy(() => import('../pages/onboarding/WelcomeEvents.jsx'));
const Stats = lazy(() => import('../pages/stats/index.jsx'));
const Explore = lazy(() => import('../pages/explore/index.jsx'));
const StatsItem = lazy(() => import('../pages/stats/Item.jsx'));
const ShadeEditor = lazy(() => import('../pages/shades/ShadeEditor.jsx'));
const Notifications = lazy(() => import('../pages/notifications/index.jsx'));
const Interlinked = lazy(() => import('../pages/interlinked/index.jsx'));
const Base = lazy(() => import('../pages/base/index.jsx'));
const Admin = lazy(() => import('../pages/admin/index.jsx'));
const SubmitEvent = lazy(() => import('../pages/events/Submit.jsx'));
const BrowsePlans = lazy(() => import('../pages/events/Browse.jsx'));
const Roulette = lazy(() => import('../pages/events/Roulette.jsx'));
const EventPage = lazy(() => import('../pages/events/EventPage.jsx'));
const GroupPage = lazy(() => import('../pages/events/GroupPage.jsx'));
const GroupsList = lazy(() => import('../pages/events/GroupsList.jsx'));
const Rewind = lazy(() => import('../pages/rewind/index.jsx'));
const Room = lazy(() => import('../pages/room/index.jsx'));
const Sky = lazy(() => import('../pages/sky/index.jsx'));
const QuickBuilder = lazy(() => import('../pages/build/QuickBuilder.jsx'));
const Chaar = lazy(() => import('../pages/play/Chaar.jsx'));
const Quiz = lazy(() => import('../pages/play/Quiz.jsx'));
const QuizMake = lazy(() => import('../pages/play/QuizMake.jsx'));
const Vote = lazy(() => import('../pages/play/Vote.jsx'));

const UnlockRedirect = () => {
  const { shadeId } = useParams();
  return <Navigate to={`/shades/${shadeId}/edit`} replace />;
};

const panelFallback = <PanelSkeleton />;
const lazyPanel = (Component) => (
  <Suspense fallback={panelFallback}>
    <Component />
  </Suspense>
);
const signedIn = (Component) => <ProtectedRoute>{lazyPanel(Component)}</ProtectedRoute>;
// Full-screen layers (Rewind, Room) draw their own page; no panel skeleton.
const room = (
  <Suspense fallback={null}>
    <Room />
  </Suspense>
);
const sky = (
  <Suspense fallback={null}>
    <Sky />
  </Suspense>
);
const fullPage = (Component) => (
  <Suspense fallback={null}>
    <Component />
  </Suspense>
);
const quickBuilder = (
  <Suspense fallback={null}>
    <QuickBuilder />
  </Suspense>
);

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
      // Fill the first shade step by step (Phase 36). Someone who already has a shade is sent on
      // by the page itself, so saving here can go on to the welcome box.
      { path: 'onboarding', element: signedIn(Onboarding) },
      // The welcome boxes (Phase 36): after choosing Events in the intro (no account), and after
      // the first shade.
      { path: 'welcome/events', element: lazyPanel(WelcomeEvents) },
      { path: 'welcome/:shade', element: signedIn(Welcome) },
      // Everything there is to do, in one panel (Phase 55). Open to everyone.
      { path: 'explore', element: lazyPanel(Explore) },
      // Delhi's top picks and who picked one (Phase 37). Accounts only, like the People globe.
      { path: 'stats', element: signedIn(Stats) },
      { path: 'stats/item/:itemId', element: signedIn(StatsItem) },
      // Room (Phase 42): your profile, plans, people and settings in one full-screen page. The old
      // account pages redirect, so email links and shared links keep working.
      { path: 'room/*', element: <ProtectedRoute>{room}</ProtectedRoute> },
      { path: 'me', element: <Navigate to="/room" replace /> },
      { path: 'me/settings', element: <Navigate to="/room/settings" replace /> },
      { path: 'saved', element: <Navigate to="/room/plans" replace /> },
      // Open to everyone: visitors and guests see how to submit (spec §13).
      { path: 'events/submit', element: lazyPanel(SubmitEvent) },
      // Events (Phase 11): browse and filter, one event (shared /e/ links), an organising group.
      { path: 'plans', element: lazyPanel(BrowsePlans) },
      { path: 'roulette', element: lazyPanel(Roulette) },
      // Every group, with or without plans (Phase 26): the Catalogue's Groups tab.
      { path: 'plans/groups', element: lazyPanel(GroupsList) },
      { path: 'g/:slug', element: lazyPanel(GroupPage) },
      { path: 'shades/:shadeId/edit', element: signedIn(ShadeEditor) },
      // v2 links: filling and editing are one editor now.
      { path: 'shades/:shadeId/unlock', element: <UnlockRedirect /> },
      // Public: visitors see the preview; the server applies the full-profile gate (spec §8).
      { path: 'u/:username/*', element: room },
      { path: 'notifications', element: signedIn(Notifications) },
      // The Interlinked test (spec §11.2): public; signing in happens inside the flow.
      { path: 'i/:code', element: lazyPanel(Interlinked) },
      // Base chat (spec §12): visitors read, accounts post. The server answers 404 while the flag is off.
      { path: 'base', element: lazyPanel(Base) },
      // Shared event links (link previews, spec §11.4) open the event card on the map.
      { path: 'e/:id', element: lazyPanel(EventPage) },
      // Shooting stars (Phase 43): the night sky over the globe, no account needed. MapShell draws
      // it as its own layer. Fireflies (Phase 41) became stars; their old links land in the sky.
      { path: 'sky', element: sky },
      { path: 'sky/:id', element: sky },
      { path: 'build', element: quickBuilder },
      // Things to play and send (Phase 55): none needs an account to play.
      { path: 'chaar', element: fullPage(Chaar) },
      { path: 'chaar/:n', element: fullPage(Chaar) },
      { path: 'quiz', element: <ProtectedRoute>{fullPage(QuizMake)}</ProtectedRoute> },
      { path: 'q/:code', element: fullPage(Quiz) },
      { path: 'v/:code', element: fullPage(Vote) },
      { path: 'fireflies', element: <Navigate to="/sky" replace /> },
      { path: 'f/:id', element: <Navigate to="/sky" replace /> },
      // Rewind (Phase 40): full screen over the map, not a panel (MapShell draws it on its own).
      {
        path: 'rewind/*',
        element: (
          <Suspense fallback={null}>
            <Rewind />
          </Suspense>
        ),
      },
      { path: 'connections', element: <Navigate to="/room/people" replace /> },
      // 1:1 chat is behind FEATURE_CHAT_1TO1 (off): 'Chat · coming soon' (spec §9). The pages are
      // parked in src/pages/conversations.
      { path: 'conversations/*', element: <Navigate to="/connections" replace /> },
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
