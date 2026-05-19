import { forwardRef } from 'react';
import { Search } from 'lucide-react';
import clsx from 'clsx';

const SearchInput = forwardRef(
  ({ label, error, className, id, ...rest }, ref) => {
    const inputId = id || rest.name;
    const errorMessage = typeof error === 'string' ? error : error?.message;

    return (
      <div className={clsx('flex flex-col gap-1', className)}>
        {label && (
          <label htmlFor={inputId} className="text-xs uppercase tracking-wider text-slate-400">
            {label}
          </label>
        )}
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            ref={ref}
            id={inputId}
            type="search"
            className={clsx(
              'input-soft pl-10',
              errorMessage && 'ring-2 ring-error/40 focus:ring-error/40',
            )}
            {...rest}
          />
        </div>
        {errorMessage && <span className="text-xs text-error">{errorMessage}</span>}
      </div>
    );
  },
);

SearchInput.displayName = 'SearchInput';
export default SearchInput;
