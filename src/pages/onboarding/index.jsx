import { AnimatePresence, motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { PAGE_TRANSITION } from '../../utils/animationVariants';
import IdentityStep from './steps/IdentityStep';
import PickShadeStep from './steps/PickShadeStep';
import FillShadeStep from './steps/FillShadeStep';
import AnalyzingStep from './steps/AnalyzingStep';
import ReviewStep from './steps/ReviewStep';
import CompleteStep from './steps/CompleteStep';

const Onboarding = () => {
  const step = useSelector((s) => s.onboarding.step);

  return (
    <main className="min-h-screen bg-cream-50">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={PAGE_TRANSITION.initial}
          animate={PAGE_TRANSITION.animate}
          exit={PAGE_TRANSITION.exit}
          transition={PAGE_TRANSITION.transition}
        >
          {step === 'identity' && <IdentityStep />}
          {step === 'pickShade' && <PickShadeStep />}
          {step === 'fillShade' && <FillShadeStep />}
          {step === 'analyzing' && <AnalyzingStep />}
          {step === 'review' && <ReviewStep />}
          {step === 'complete' && <CompleteStep />}
        </motion.div>
      </AnimatePresence>
    </main>
  );
};

export default Onboarding;
