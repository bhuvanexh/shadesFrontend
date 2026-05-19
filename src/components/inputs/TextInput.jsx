import { forwardRef } from 'react';
import clsx from 'clsx';

const TextInput = forwardRef(
  ({ label, error, hint, className, id, ...rest }, ref) => {
    const inputId = id || rest.name;
    const errorMessage = typeof error === 'string' ? error : error?.message;

    return (
      <div className={clsx('flex flex-col gap-1', className)}>
        {label && (
          <label htmlFor={inputId} className="text-xs uppercase tracking-wider text-slate-400">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={clsx(
            'input-soft',
            errorMessage && 'ring-2 ring-error/40 focus:ring-error/40',
          )}
          {...rest}
        />
        {errorMessage ? (
          <span className="text-xs text-error">{errorMessage}</span>
        ) : hint ? (
          <span className="text-xs text-slate-400">{hint}</span>
        ) : null}
      </div>
    );
  },
);

TextInput.displayName = 'TextInput';
export default TextInput;
