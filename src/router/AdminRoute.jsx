import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ProtectedRoute from './ProtectedRoute';
import PanelSkeleton from '../components/feedback/PanelSkeleton';
import { useMe } from '../api/users';

// The role saved at sign-in goes stale when someone is promoted later, so ask the server.
// The server still checks every admin request; this only decides what the page shows.
const AdminGate = ({ children }) => {
  const savedRole = useSelector((state) => state.auth.user?.role);
  const { data: me, isLoading } = useMe();
  const role = me?.role ?? (isLoading ? null : savedRole);
  if (role === null) return <PanelSkeleton />;
  return role === 'admin' ? children : <Navigate to="/" replace />;
};

const AdminRoute = ({ children }) => (
  <ProtectedRoute>
    <AdminGate>{children}</AdminGate>
  </ProtectedRoute>
);
export default AdminRoute;
