import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import ProtectedRoute from './ProtectedRoute';

const AdminRoute = ({ children }) => {
  const role = useSelector((state) => state.auth.user?.role);
  return (
    <ProtectedRoute>{role === 'admin' ? children : <Navigate to="/" replace />}</ProtectedRoute>
  );
};
export default AdminRoute;
