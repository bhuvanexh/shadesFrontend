import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { shadeRegistry } from '../../shades/registry';
import { useMyShades, useUpdateShade, useDeleteShade } from '../../api/shades';
import Loader from '../../components/feedback/Loader';
import ErrorState from '../../components/feedback/ErrorState';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import CoralButton from '../../components/buttons/CoralButton';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';
import { useState } from 'react';

const EditShade = () => {
  const { shadeId } = useParams();
  const navigate = useNavigate();
  const shade = shadeRegistry[shadeId];
  const { data: myShades, isLoading, isError, refetch } = useMyShades();
  const updateShade = useUpdateShade();
  const deleteShade = useDeleteShade();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!shade) return <Navigate to="/me" replace />;
  if (isLoading) {
    return (
      <div className="pt-24 flex justify-center">
        <Loader />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="pt-24 max-w-xl mx-auto">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const stored = myShades?.find((s) => s.shade === shadeId);
  if (!stored) return <Navigate to={`/shades/${shadeId}/unlock`} replace />;
  const FillForm = shade.FillForm;

  return (
    <div className="max-w-xl mx-auto pt-24 px-4 space-y-6">
      <header className="space-y-2">
        <SecondaryButton onClick={() => navigate('/me')} className="text-xs">
          ← Back to your profile
        </SecondaryButton>
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">
          Edit {shade.name}
        </h1>
      </header>

      <FillForm
        defaultValues={stored.data}
        submitLabel="Save changes"
        loading={updateShade.isPending}
        onSubmit={async (data) => {
          await updateShade.mutateAsync({ shadeId, data }).catch(() => {});
          navigate('/me');
        }}
      />

      <div className="pt-6 border-t border-cream-200 flex justify-end">
        <CoralButton onClick={() => setConfirmDelete(true)} className="text-sm py-2 px-4">
          Remove this shade
        </CoralButton>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        destructive
        title={`Remove ${shade.name}`}
        description="You will lose this shade's data and access to the globe in this shade until you fill it again."
        confirmLabel="Remove"
        onConfirm={async () => {
          await deleteShade.mutateAsync(shadeId).catch(() => {});
          setConfirmDelete(false);
          navigate('/me');
        }}
        onCancel={() => setConfirmDelete(false)}
        loading={deleteShade.isPending}
      />
    </div>
  );
};

export default EditShade;
