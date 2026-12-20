import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { eventsApi } from '../../api/events';
import { recurrenceLabel } from '../../events/time';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';

const when = (value) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));

/**
 * Saved events, as a panel over the map. Tapping one opens its card on the map. A saved weekly
 * event stays saved and shows its next date.
 */
const SavedEvents = ({ embedded = false }) => {
  const {
    data: events = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['saved-events'],
    queryFn: eventsApi.saved,
  });
  return (
    <div className={embedded ? 'space-y-4' : 'panel-page space-y-4 pt-2'}>
      {!embedded && (
        <PanelHead
          kana={VOICE.saved.kana}
          kicker={VOICE.saved.kicker}
          title={VOICE.saved.title}
          accent={VOICE.saved.accent}
          sub="Events you kept for later."
          accentColor="var(--noir-events)"
        />
      )}
      {isLoading ? (
        <PanelSkeleton rows={3} label="Loading your saved plans" />
      ) : isError ? (
        <ErrorState title="Couldn’t load your saved plans" onRetry={refetch} />
      ) : events.length ? (
        <ul className="space-y-2">
          {events.map((event) => (
            <li key={event._id}>
              <Link
                to={`/?mode=events&event=${event._id}`}
                className="card-soft-sm block hover:shadow-soft-md transition-shadow"
              >
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  {event.type?.emoji} {event.type?.name} · {when(event.startsAt)}
                </p>
                <h2 className="text-lg font-semibold text-slate-800">{event.title}</h2>
                <p className="text-sm text-slate-600">
                  {event.venueName} · {event.area}
                </p>
                {event.recurrence && (
                  <p className="text-xs text-slate-500">{recurrenceLabel(event.recurrence)}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <section className="card-soft-sm space-y-2">
          <h2 className="font-semibold text-slate-800">{VOICE.empty.saved}</h2>
          <p className="text-sm text-slate-600">Tap the heart on an event to keep it close.</p>
          <Link to="/?mode=events" className="underline text-sm tap-link">
            See what’s on →
          </Link>
        </section>
      )}
    </div>
  );
};

export default SavedEvents;
