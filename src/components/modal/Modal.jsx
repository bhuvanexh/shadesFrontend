import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';
import IconButton from '../buttons/IconButton';

const Modal = ({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
  hideCloseButton = false,
}) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="absolute inset-0 bg-slate-800/30 backdrop-blur-soft"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            className={clsx('relative bg-white rounded-soft shadow-soft-lg p-6 w-full', maxWidth)}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            {(title || !hideCloseButton) && (
              <header className="flex items-center justify-between mb-4">
                {title ? (
                  <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
                ) : (
                  <span />
                )}
                {!hideCloseButton && (
                  <IconButton onClick={onClose} label="Close">
                    <X className="w-4 h-4" />
                  </IconButton>
                )}
              </header>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Modal;
