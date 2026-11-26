import { X } from 'lucide-react';
import EventRow from '../../components/events/EventRow';
import { venueLine } from '../../events/format';

/** Several plans at one place (Phase 11): a short list instead of signs stacked on each other. */
const VenueSheet = ({ events, now, onOpen, onClose }) => {
  if (!events.length) return null;
  return (
    <aside className="map-sheet surf is-open venue-sheet" aria-label="Plans at this place">
      <button type="button" className="venue-sheet-x" aria-label="Close" onClick={onClose}>
        <X size={17} aria-hidden="true" />
      </button>
      <p className="venue-sheet-kicker">{events.length} plans here</p>
      <h2 className="venue-sheet-title">{venueLine(events[0])}</h2>
      <div className="venue-sheet-list">
        {events.map((e) => (
          <EventRow key={e.id} event={e} now={now} onOpen={onOpen} />
        ))}
      </div>
    </aside>
  );
};

export default VenueSheet;
