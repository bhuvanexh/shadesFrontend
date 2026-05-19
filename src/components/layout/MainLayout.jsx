import { Outlet, useLocation } from 'react-router-dom';
import TopBar from './TopBar';

const MainLayout = () => {
  const location = useLocation();
  const isWorld = location.pathname === '/world' || location.pathname.startsWith('/world/');
  return (
    <div className="min-h-screen bg-cream-50">
      <TopBar showWorldControls={isWorld} />
      <main className={isWorld ? '' : 'pt-20 pb-12 px-4'}>
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;
