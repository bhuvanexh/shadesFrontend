import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { store, persistor } from './redux/store';
import { queryClient } from './api/queryClient';
import App from './App.jsx';
import { initAnalytics } from './analytics/track';
import Loader from './components/feedback/Loader.jsx';
// Self-hosted fonts, Latin subset only, font-display: swap (spec §15, DECISIONS Phase 3).
import '@fontsource/rajdhani/latin-600.css';
import '@fontsource/rajdhani/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-300-italic.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import './css/global.css';
import './theme/tokens.css';
import './theme/noir.css';
import './theme/panels.css';
import './theme/motion.css';
import './theme/events.css';
import './theme/interactions.css';

// Analytics loads once the page is idle, after the map has painted (off unless configured).
initAnalytics();

createRoot(document.getElementById('root')).render(
  // <StrictMode>
  <Provider store={store}>
    <PersistGate
      loading={
        <div className="min-h-screen flex items-center justify-center">
          <Loader label="Loading" />
        </div>
      }
      persistor={persistor}
    >
      <QueryClientProvider client={queryClient}>
        <App />
        {import.meta.env.DEV && import.meta.env.VITE_QUERY_DEVTOOLS === 'true' && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
      </QueryClientProvider>
    </PersistGate>
  </Provider>,
  // </StrictMode>,
);
