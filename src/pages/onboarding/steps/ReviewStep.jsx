import { useDispatch, useSelector } from 'react-redux';
import { shadeRegistry } from '../../../shades/registry';
import { useMyShades, useUpdateShade } from '../../../api/shades';
import { setOnboardingStep } from '../../../redux/slices/onboardingSlice';
import Loader from '../../../components/feedback/Loader';
import ErrorState from '../../../components/feedback/ErrorState';

const ReviewStep = () => {
  const dispatch = useDispatch();
  const pickedShade = useSelector((s) => s.onboarding.pickedShade);
  const shade = pickedShade ? shadeRegistry[pickedShade] : null;

  const { data: myShades, isLoading, isError, refetch } = useMyShades();
  const updateShade = useUpdateShade();

  if (!shade) return null;
  if (isLoading) {
    return (
      <div className="py-24 flex justify-center">
        <Loader label="Loading what we found" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const stored = (myShades || []).find((s) => s.shade === pickedShade);
  const FillForm = shade.FillForm;

  const onSubmit = async (data) => {
    try {
      await updateShade.mutateAsync({ shadeId: shade.id, data });
      dispatch(setOnboardingStep('complete'));
    } catch (_) {
      /* toast in hook */
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">
          Here is what we found
        </h1>
        <p className="text-sm text-slate-600">
          Edit anything that does not feel right, then confirm.
        </p>
      </header>
      <FillForm
        defaultValues={stored?.data}
        onSubmit={onSubmit}
        loading={updateShade.isPending}
        submitLabel="Confirm"
      />
    </div>
  );
};

export default ReviewStep;
