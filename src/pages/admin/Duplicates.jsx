import { useQuery } from '@tanstack/react-query';
import { eventsApi } from '../../api/events';
import { dayKey, dayLabel } from '../../events/time';
import { formatClock } from '../../events/scrub';

/** Duplicate warnings (spec §13): same shade, ±90 min, within 300 m, similar title. */
export const DuplicateList = ({ duplicates = [] }) => {
  if (!duplicates.length) return null;
  return (
    <div className="admin-dupes" role="alert">
      <strong>Possible duplicate{duplicates.length > 1 ? 's' : ''}</strong>
      <ul>
        {duplicates.map((d) => (
          <li key={d._id}>
            “{d.title}” · {dayLabel(dayKey(d.startsAt))} {formatClock(new Date(d.startsAt))} ·{' '}
            {d.venueName} ({d.status}) — {d.minutesApart} min apart, {d.meters} m away,{' '}
            {Math.round(d.similarity * 100)}% title match
          </li>
        ))}
      </ul>
    </div>
  );
};

const Duplicates = ({ eventId }) => {
  const { data } = useQuery({
    queryKey: ['admin', 'duplicates', eventId],
    queryFn: () => eventsApi.duplicates(eventId),
  });
  return <DuplicateList duplicates={data} />;
};

export default Duplicates;
