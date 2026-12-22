import { Link } from 'react-router-dom';
import { SlidersHorizontal, Ticket } from 'lucide-react';
import SurpriseButton from '../../components/map-ui/SurpriseButton';

const WHEN_TEXT = {
  upcoming: 'coming up',
  today: 'today',
  tomorrow: 'tomorrow',
  weekend: 'this weekend',
  week: 'in the next 7 days',
};

/**
 * The Events bottom bar (Phase 11, owner): just the dice, the count, and one Plans button. All
 * the filters live in the Plans panel; the button shows how many are on.
 */
const EventsDock = ({
  count,
  when,
  filterCount,
  loading,
  rolling = false,
  onOpenPlans,
  onSurprise,
  dockRef,
}) => (
  <section className="events-dock" ref={dockRef} aria-label="Events">
    <SurpriseButton onClick={onSurprise} rolling={rolling} />
    <Link
      to="/roulette"
      className="events-dock-plans surf"
      aria-label="Fix my Delhi weekend ticket roulette"
      title="Fix my weekend (3 ticket roulette)"
    >
      <Ticket size={16} aria-hidden="true" />
      <span className="events-dock-plans-label">Roulette</span>
    </Link>
    <p className="events-dock-count surf" aria-live="polite">
      {rolling ? (
        <span className="dock-rolling">
          <span className="dock-spinner" aria-hidden="true" />
          Picking a plan for you…
        </span>
      ) : loading ? (
        'Finding plans…'
      ) : (
        <>
          <strong>{count}</strong> {count === 1 ? 'plan' : 'plans'} {WHEN_TEXT[when] || ''}
          <span className="events-dock-where"> in Delhi NCR</span>
        </>
      )}
    </p>
    <button
      type="button"
      className={`events-dock-plans surf${filterCount ? ' is-filtered' : ''}`}
      onClick={onOpenPlans}
      aria-label={
        filterCount
          ? `Open the catalogue, ${filterCount} ${filterCount === 1 ? 'filter' : 'filters'} on`
          : 'Open the catalogue and filters'
      }
    >
      <SlidersHorizontal size={17} aria-hidden="true" />
      <span className="events-dock-plans-label">Catalogue</span>
      {filterCount > 0 && (
        <span className="events-dock-badge" aria-hidden="true">
          {filterCount}
        </span>
      )}
    </button>
  </section>
);

export default EventsDock;
