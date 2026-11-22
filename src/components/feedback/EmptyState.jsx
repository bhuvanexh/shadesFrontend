import clsx from 'clsx';

const EmptyState = ({ icon: Icon, title, description, action, className }) => (
  <div
    className={clsx('flex flex-col items-center justify-center text-center gap-3 py-12', className)}
  >
    {Icon && (
      <div className="w-14 h-14 rounded-pill bg-cream-100 flex items-center justify-center text-slate-400">
        <Icon className="w-7 h-7" />
      </div>
    )}
    {title && <h3 className="text-lg font-semibold text-slate-800">{title}</h3>}
    {description && <p className="text-sm text-slate-600 max-w-sm">{description}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export default EmptyState;
