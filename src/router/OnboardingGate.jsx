import { useSelector } from 'react-redux';
import { Navigate, Outlet } from 'react-router-dom';

const OnboardingGate = ({ inverse = false, children }) => {
  const { user } = useSelector((state) => state.auth);
  const hasUnlocked = (user?.unlockedShades?.length || 0) > 0;

  if (!inverse && !hasUnlocked) return <Navigate to="/onboarding" replace />;
  if (inverse && hasUnlocked) return <Navigate to="/world" replace />;
  return children || <Outlet />;
};

export default OnboardingGate;
