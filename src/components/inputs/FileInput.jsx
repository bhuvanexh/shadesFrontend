import { forwardRef, useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import clsx from 'clsx';

const FileInput = forwardRef(
  (
    {
      label,
      accept = 'image/jpeg,image/png,image/webp',
      maxSizeBytes = 2 * 1024 * 1024,
      onChange,
      value,
      error,
      className,
      id,
      name = 'file',
    },
    ref,
  ) => {
    const internalRef = useRef(null);
    const fileRef = ref || internalRef;
    const [preview, setPreview] = useState(null);
    const [localError, setLocalError] = useState(null);
    const errorMessage = typeof error === 'string' ? error : error?.message || localError;
    const inputId = id || name;

    useEffect(() => {
      if (!value) {
        setPreview(null);
        return undefined;
      }
      if (typeof value === 'string') {
        setPreview(value);
        return undefined;
      }
      const url = URL.createObjectURL(value);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }, [value]);

    const handleChange = (e) => {
      const file = e.target.files?.[0];
      setLocalError(null);
      if (!file) {
        onChange?.(null);
        return;
      }
      if (file.size > maxSizeBytes) {
        setLocalError(`File must be under ${Math.round(maxSizeBytes / 1024 / 1024)} MB`);
        onChange?.(null);
        e.target.value = '';
        return;
      }
      onChange?.(file);
    };

    const clear = () => {
      setLocalError(null);
      onChange?.(null);
      if (fileRef.current) fileRef.current.value = '';
    };

    return (
      <div className={clsx('flex flex-col gap-1', className)}>
        {label && (
          <label htmlFor={inputId} className="text-xs uppercase tracking-wider text-slate-400">
            {label}
          </label>
        )}
        <div className="flex items-center gap-3">
          <label
            htmlFor={inputId}
            className={clsx(
              'flex items-center justify-center w-20 h-20 rounded-soft-sm cursor-pointer overflow-hidden',
              preview ? 'bg-cream-100' : 'bg-cream-50 border border-cream-200 hover:bg-cream-100',
              'transition-colors duration-200',
            )}
          >
            {preview ? (
              <img src={preview} alt="" className="w-full h-full object-cover" />
            ) : (
              <ImageIcon className="w-6 h-6 text-slate-400" />
            )}
          </label>
          <input
            ref={fileRef}
            id={inputId}
            name={name}
            type="file"
            accept={accept}
            onChange={handleChange}
            className="hidden"
          />
          <div className="flex flex-col gap-1">
            <span className="text-sm text-slate-600">JPEG, PNG, or WebP · up to 2 MB</span>
            {preview && (
              <button
                type="button"
                onClick={clear}
                className="btn-ghost text-xs px-2 py-1 inline-flex items-center gap-1 w-fit"
              >
                <X className="w-3 h-3" /> Remove
              </button>
            )}
          </div>
        </div>
        {errorMessage && <span className="text-xs text-error">{errorMessage}</span>}
      </div>
    );
  },
);

FileInput.displayName = 'FileInput';
export default FileInput;
