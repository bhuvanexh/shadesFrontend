import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { router } from './router';
import { TimeThemeProvider } from './theme/useTimeTheme';
import { trackPageview } from './analytics/track';
import useKeyboardInset from './hooks/useKeyboardInset';

// One page view per route change (the map shell stays mounted, so this follows the router).
const usePageviews = () =>
  useEffect(() => {
    let last = null;
    const report = (path) => {
      if (path === last) return;
      last = path;
      trackPageview(path);
    };
    report(router.state.location.pathname);
    return router.subscribe((state) => report(state.location.pathname));
  }, []);

const App = () => {
  usePageviews();
  // Sheets stay above the phone keyboard (Phase 38c).
  useKeyboardInset();
  return (
    <TimeThemeProvider>
      <RouterProvider router={router} />
      <Toaster
        // Top centre (Phase 36): top-right sat on the side panel's close button on desktop.
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'var(--app-surface, #FAF8F3)',
            color: 'var(--app-text, #2C3344)',
            borderRadius: '14px',
            boxShadow: '0 8px 32px rgba(149, 156, 213, 0.12)',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#7BA88A', secondary: '#FAF8F3' } },
          error: { iconTheme: { primary: '#E5524A', secondary: '#FAF8F3' } },
        }}
      />
    </TimeThemeProvider>
  );
};

export default App;
