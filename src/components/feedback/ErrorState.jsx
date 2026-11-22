import clsx from 'clsx';
import { CloudOff } from 'lucide-react';
import SecondaryButton from '../buttons/SecondaryButton';

const ErrorState = ({
  title = 'Something went sideways',
  description = 'Try again in a moment.',
  onRetry,
  className,
}) => (
  <div
    className={clsx('flex flex-col items-center justify-center text-center gap-3 py-12', className)}
  >
    <div className="w-14 h-14 rounded-pill bg-cream-100 flex items-center justify-center text-error">
      <CloudOff className="w-7 h-7" />
    </div>
    <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
    <p className="text-sm text-slate-600 max-w-sm">{description}</p>
    {onRetry && <SecondaryButton onClick={onRetry}>Try again</SecondaryButton>}
  </div>
);

export default ErrorState;
