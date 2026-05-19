import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { shadeRegistry } from '../../../shades/registry';
import { useMyShades } from '../../../api/shades';
import { useMe } from '../../../api/users';
import { resetOnboarding } from '../../../redux/slices/onboardingSlice';
import { updateUser } from '../../../redux/slices/authSlice';
import { setActiveShade } from '../../../redux/slices/uiSlice';
import PrimaryButton from '../../../components/buttons/PrimaryButton';

const CompleteStep = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const pickedShade = useSelector((s) => s.onboarding.pickedShade);
  const shade = pickedShade ? shadeRegistry[pickedShade] : null;

  // Refresh client cache so /world can read fresh state.
  const { data: me } = useMe();
  useMyShades();

  // Sync the refreshed user into Redux (so unlockedShades is current).
  useEffect(() => {
    if (me) dispatch(updateUser(me));
  }, [me, dispatch]);

  const goToWorld = () => {
    if (pickedShade) dispatch(setActiveShade(pickedShade));
    dispatch(resetOnboarding());
    navigate('/world', { replace: true });
  };

  useEffect(() => {
    const t = setTimeout(goToWorld, 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="max-w-xl mx-auto px-4 py-24 flex flex-col items-center gap-6 text-center">
      <div className="w-16 h-16 rounded-pill bg-periwinkle-100 flex items-center justify-center text-periwinkle-700">
        {shade?.icon ? <shade.icon className="w-8 h-8" /> : null}
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-slate-800">
          You are in.
        </h1>
        <p className="text-slate-600">
          The world is now in your {shade?.name?.toLowerCase() || 'shade'} shade.
        </p>
      </div>
      <PrimaryButton onClick={goToWorld}>Open the world</PrimaryButton>
    </div>
  );
};

export default CompleteStep;
