import clsx from 'clsx';

const IconButton = ({ className, children, type = 'button', label, ...rest }) => (
  <button
    type={type}
    aria-label={label}
    className={clsx(
      'inline-flex items-center justify-center w-10 h-10 rounded-pill',
      'text-slate-600 hover:text-slate-800 hover:bg-cream-100',
      'transition-colors duration-200',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      className,
    )}
    {...rest}
  >
    {children}
  </button>
);

export default IconButton;
