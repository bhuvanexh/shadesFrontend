import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { setOnboardingStep } from '../../../redux/slices/onboardingSlice';

const IdentityStep = () => {
  const { user, token } = useSelector((s) => s.auth);
  const dispatch = useDispatch();

  useEffect(() => {
    if (user && token) {
      dispatch(setOnboardingStep('pickShade'));
    }
  }, [user, token, dispatch]);

  if (!token) return <Navigate to="/register" replace />;
  return null;
};

export default IdentityStep;
