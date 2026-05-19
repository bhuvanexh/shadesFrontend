import clsx from 'clsx';

const FormField = ({ label, htmlFor, error, hint, className, children }) => {
  const errorMessage = typeof error === 'string' ? error : error?.message;
  return (
    <div className={clsx('flex flex-col gap-1', className)}>
      {label && (
        <label htmlFor={htmlFor} className="text-xs uppercase tracking-wider text-slate-400">
          {label}
        </label>
      )}
      {children}
      {errorMessage ? (
        <span className="text-xs text-error">{errorMessage}</span>
      ) : hint ? (
        <span className="text-xs text-slate-400">{hint}</span>
      ) : null}
    </div>
  );
};

export default FormField;
