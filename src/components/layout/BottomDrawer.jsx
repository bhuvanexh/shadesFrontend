import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import IconButton from '../buttons/IconButton';
import { BOTTOM_DRAWER_SLIDE } from '../../utils/animationVariants';

const BottomDrawer = ({ open, onClose, children, ariaLabel }) => {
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
        <motion.div className="fixed inset-0 z-40">
          <motion.div
            className="absolute inset-0 bg-slate-800/20 backdrop-blur-soft"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
          <motion.aside
            className="absolute bottom-0 inset-x-0 max-h-[88vh] bg-white rounded-t-soft shadow-soft-lg overflow-y-auto scrollbar-soft"
            initial={BOTTOM_DRAWER_SLIDE.initial}
            animate={BOTTOM_DRAWER_SLIDE.animate}
            exit={BOTTOM_DRAWER_SLIDE.exit}
            transition={BOTTOM_DRAWER_SLIDE.transition}
            role="dialog"
            aria-label={ariaLabel}
          >
            <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-soft px-4 py-3 flex justify-between items-center">
              <div className="w-12 h-1 bg-cream-200 rounded-pill mx-auto" />
              <IconButton onClick={onClose} label="Close">
                <X className="w-4 h-4" />
              </IconButton>
            </div>
            <div className="p-4 pt-0">{children}</div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BottomDrawer;
