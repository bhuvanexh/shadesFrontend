import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { router } from './router';

const App = () => (
  <>
    <RouterProvider router={router} />
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3500,
        style: {
          background: '#FAF8F3',
          color: '#2C3344',
          borderRadius: '14px',
          boxShadow: '0 8px 32px rgba(149, 156, 213, 0.12)',
          fontSize: '14px',
        },
        success: { iconTheme: { primary: '#7BA88A', secondary: '#FAF8F3' } },
        error:   { iconTheme: { primary: '#E5524A', secondary: '#FAF8F3' } },
      }}
    />
  </>
);

export default App;
