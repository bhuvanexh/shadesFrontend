import { useIsFetching } from '@tanstack/react-query';

/**
 * A thin line at the top of the screen while something loads for the first time (a panel's data,
 * a profile). Background refreshes (polling, refetches) don't show it, and quick loads never
 * flash it (CSS delay). Styles in theme/motion.css.
 */
const TopProgress = () => {
  const loading = useIsFetching({ predicate: (q) => q.state.status === 'pending' }) > 0;
  return <div className={`top-progress${loading ? ' is-on' : ''}`} aria-hidden="true" />;
};

export default TopProgress;
