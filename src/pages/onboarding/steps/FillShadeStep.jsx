import { useDispatch, useSelector } from 'react-redux';
import { shadeRegistry } from '../../../shades/registry';
import {
  setFillMethod,
  setOnboardingStep,
  setPendingShadeId,
  setPickedShade,
} from '../../../redux/slices/onboardingSlice';
import { useFillShade, useFillFromLink } from '../../../api/shades';
import ShadeMethodToggle from '../../shades/components/ShadeMethodToggle';
import SecondaryButton from '../../../components/buttons/SecondaryButton';

const FillShadeStep = () => {
  const dispatch = useDispatch();
  const pickedShade = useSelector((s) => s.onboarding.pickedShade);
  const fillMethod = useSelector((s) => s.onboarding.fillMethod) || 'manual';

  const shade = pickedShade ? shadeRegistry[pickedShade] : null;
  const fillShade = useFillShade();
  const fillFromLink = useFillFromLink();

  if (!shade) {
    dispatch(setOnboardingStep('pickShade'));
    return null;
  }

  const FillForm = shade.FillForm;
  const LinkInput = shade.LinkInput;

  const onManualSubmit = async (data) => {
    try {
      await fillShade.mutateAsync({ shadeId: shade.id, data });
      dispatch(setOnboardingStep('complete'));
    } catch (_) {
      /* toast handled in hook */
    }
  };

  const onLinkSubmit = async ({ url }) => {
    try {
      const result = await fillFromLink.mutateAsync({ shadeId: shade.id, url });
      dispatch(setPendingShadeId(result?.jobId || null));
      dispatch(setOnboardingStep('analyzing'));
    } catch (_) {
      /* toast handled in hook */
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12 space-y-6">
      <header className="space-y-2">
        <button
          type="button"
          onClick={() => {
            dispatch(setPickedShade(null));
            dispatch(setOnboardingStep('pickShade'));
          }}
          className="btn-ghost text-xs"
        >
          ← Pick a different shade
        </button>
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">
          Tell us about your {shade.name}
        </h1>
        {shade.hasExternalLink && (
          <p className="text-sm text-slate-600">
            Fill it yourself, or drop {shade.externalLinkLabel || 'a link'} and we will read it.
          </p>
        )}
      </header>

      {shade.hasExternalLink && (
        <ShadeMethodToggle
          method={fillMethod}
          onChange={(m) => dispatch(setFillMethod(m))}
        />
      )}

      {fillMethod === 'manual' || !shade.hasExternalLink ? (
        <FillForm onSubmit={onManualSubmit} loading={fillShade.isPending} />
      ) : LinkInput ? (
        <LinkInput onSubmit={onLinkSubmit} loading={fillFromLink.isPending} />
      ) : (
        <div className="card-soft-sm space-y-3">
          <p className="text-slate-600 text-sm">
            This shade does not support links. Try filling it yourself.
          </p>
          <SecondaryButton onClick={() => dispatch(setFillMethod('manual'))}>
            Switch to manual
          </SecondaryButton>
        </div>
      )}
    </div>
  );
};

export default FillShadeStep;
