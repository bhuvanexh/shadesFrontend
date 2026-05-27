import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { shadeRegistry } from '../../shades/registry';
import {
  useFillShade,
  useFillFromLink,
  useShadeAnalysisStatus,
  useUpdateShade,
  useMyShades,
} from '../../api/shades';
import { setActiveShade } from '../../redux/slices/uiSlice';
import ShadeMethodToggle from './components/ShadeMethodToggle';
import Loader from '../../components/feedback/Loader';
import ErrorState from '../../components/feedback/ErrorState';
import SecondaryButton from '../../components/buttons/SecondaryButton';

const UnlockShade = () => {
  const { shadeId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const shade = shadeRegistry[shadeId];
  const [method, setMethod] = useState('manual');
  const [phase, setPhase] = useState('fill'); // fill | analyzing | review

  const fillShade = useFillShade();
  const fillFromLink = useFillFromLink();
  const updateShade = useUpdateShade();
  const { data: myShades = [] } = useMyShades();

  const enableStatus = phase === 'analyzing' && !!shadeId;
  const { data: statusData } = useShadeAnalysisStatus(shadeId, enableStatus);

  if (!shade) return <Navigate to="/world" replace />;

  if (enableStatus && statusData?.analysisStatus === 'ready') {
    setTimeout(() => setPhase('review'), 0);
  }
  if (enableStatus && statusData?.analysisStatus === 'failed') {
    setTimeout(() => {
      setPhase('fill');
      setMethod('manual');
    }, 0);
  }

  const goToWorld = () => {
    dispatch(setActiveShade(shadeId));
    navigate('/world', { replace: true });
  };

  if (phase === 'analyzing') {
    if (statusData?.analysisStatus === 'failed') {
      return (
        <div className="max-w-xl mx-auto pt-24 px-4">
          <ErrorState
            title="We could not read that"
            description={statusData?.analysisError || 'Try filling this shade yourself instead.'}
            onRetry={() => {
              setPhase('fill');
              setMethod('manual');
            }}
          />
        </div>
      );
    }
    return (
      <div className="max-w-xl mx-auto pt-24 px-4 flex flex-col items-center gap-4 text-center">
        <Loader size={88} />
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">
          Reading your {shade.name.toLowerCase()} taste…
        </h1>
        <p className="text-sm text-slate-600">This usually takes a few seconds.</p>
      </div>
    );
  }

  if (phase === 'review') {
    const stored = myShades.find((s) => s.shade === shadeId);
    const FillForm = shade.FillForm;
    return (
      <div className="max-w-xl mx-auto pt-24 px-4 space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">Here is what we found</h1>
          <p className="text-sm text-slate-600">Edit anything before confirming.</p>
        </header>
        <FillForm
          defaultValues={stored?.data}
          submitLabel="Confirm"
          loading={updateShade.isPending}
          onSubmit={async (data) => {
            await updateShade.mutateAsync({ shadeId, data }).catch(() => {});
            goToWorld();
          }}
        />
      </div>
    );
  }

  const FillForm = shade.FillForm;
  const LinkInput = shade.LinkInput;

  return (
    <div className="max-w-xl mx-auto pt-24 px-4 space-y-6">
      <header className="space-y-2">
        <SecondaryButton onClick={() => navigate('/world')} className="text-xs">
          ← Back to the world
        </SecondaryButton>
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">
          Unlock {shade.name}
        </h1>
        {shade.hasExternalLink && (
          <p className="text-sm text-slate-600">
            Fill it yourself, or drop {shade.externalLinkLabel || 'a link'} and we will read it.
          </p>
        )}
      </header>

      {shade.hasExternalLink && (
        <ShadeMethodToggle method={method} onChange={setMethod} />
      )}

      {method === 'manual' || !shade.hasExternalLink ? (
        <FillForm
          onSubmit={async (data) => {
            await fillShade.mutateAsync({ shadeId, data }).catch(() => {});
            goToWorld();
          }}
          loading={fillShade.isPending}
        />
      ) : (
        <LinkInput
          onSubmit={async ({ value }) => {
            const field = shade.linkInputField || 'url';
            await fillFromLink
              .mutateAsync({ shadeId, body: { [field]: value } })
              .then(() => setPhase('analyzing'))
              .catch(() => {});
          }}
          loading={fillFromLink.isPending}
        />
      )}
    </div>
  );
};

export default UnlockShade;
