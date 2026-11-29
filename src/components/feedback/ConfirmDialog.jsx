import Modal from '../modal/Modal';
import PrimaryButton from '../buttons/PrimaryButton';
import SecondaryButton from '../buttons/SecondaryButton';
import DangerButton from '../buttons/DangerButton';

const ConfirmDialog = ({
  open,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
  loading = false,
}) => {
  return (
    <Modal open={open} onClose={onCancel} maxWidth="max-w-md">
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-800">{title}</h2>
        {description && <p className="text-sm text-slate-600">{description}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </SecondaryButton>
          {destructive ? (
            <DangerButton solid onClick={onConfirm} disabled={loading}>
              {loading ? 'Working…' : confirmLabel}
            </DangerButton>
          ) : (
            <PrimaryButton onClick={onConfirm} disabled={loading}>
              {loading ? 'Working…' : confirmLabel}
            </PrimaryButton>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
