import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { shadeRegistry } from '../../../shades/registry';
import { useShadeAnalysisStatus } from '../../../api/shades';
import {
  setFillMethod,
  setOnboardingStep,
} from '../../../redux/slices/onboardingSlice';
import Loader from '../../../components/feedback/Loader';
import ErrorState from '../../../components/feedback/ErrorState';
import SecondaryButton from '../../../components/buttons/SecondaryButton';

const AnalyzingStep = () => {
  const dispatch = useDispatch();
  const pickedShade = useSelector((s) => s.onboarding.pickedShade);
  const shade = pickedShade ? shadeRegistry[pickedShade] : null;

  const { data, isError } = useShadeAnalysisStatus(pickedShade, !!pickedShade);
  const status = data?.analysisStatus;

  useEffect(() => {
    if (status === 'ready') {
      dispatch(setOnboardingStep('review'));
    }
  }, [status, dispatch]);

  if (!shade) return null;

  if (status === 'failed' || isError || data?.timedOut) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <ErrorState
          title={data?.timedOut ? 'Analysis is taking longer than usual' : 'We could not read that'}
          description={
            data?.timedOut
              ? 'The job is still queued but we have stopped polling. Retry, or fill this shade manually.'
              : data?.analysisError ||
                'That source did not work for us. Try filling this shade yourself instead.'
          }
          onRetry={() => {
            dispatch(setFillMethod('manual'));
            dispatch(setOnboardingStep('fillShade'));
          }}
        />
        <div className="text-center mt-4">
          <SecondaryButton
            onClick={() => {
              dispatch(setFillMethod('manual'));
              dispatch(setOnboardingStep('fillShade'));
            }}
          >
            Try manual fill
          </SecondaryButton>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-24 flex flex-col items-center gap-6 text-center">
      <Loader size={88} />
      <div className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">
          Reading your {shade.name.toLowerCase()} taste…
        </h1>
        <p className="text-sm text-slate-600">This usually takes a few seconds.</p>
      </div>
    </div>
  );
};

export default AnalyzingStep;
