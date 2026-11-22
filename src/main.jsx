import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { store, persistor } from './redux/store';
import { queryClient } from './api/queryClient';
import App from './App.jsx';
import Loader from './components/feedback/Loader.jsx';
import './css/global.css';
import './theme/tokens.css';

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
