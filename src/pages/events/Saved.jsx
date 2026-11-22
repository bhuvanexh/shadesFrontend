import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { eventsApi } from '../../api/events';
import '../admin/admin.css';

const SavedEvents = () => {
  const { data: events = [], isLoading } = useQuery({
    queryKey: ['saved-events'],
    queryFn: eventsApi.saved,
  });
  return (
    <main className="admin-page">
      <header>
        <Link to="/">← Back to globe</Link>
        <div>
          <p>YOUR WISHLIST</p>
          <h1>Plans for later.</h1>
          <span>Events you saved for another time.</span>
        </div>
      </header>
      <div className="saved-events">
        {isLoading ? (
          'Loading your saved plans…'
        ) : events.length ? (
          events.map((event) => (
            <article className="admin-card" key={event._id}>
              <p>
                {event.type?.emoji} {event.type?.name}
              </p>
              <h2>{event.title}</h2>
              <p>
                {event.venueName} · {event.area}
              </p>
              <p>
                {new Intl.DateTimeFormat('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(event.startsAt))}
              </p>
            </article>
          ))
        ) : (
          <section className="admin-card">
            <h2>No saved plans yet</h2>
            <p>Tap the heart on an event to keep it close.</p>
            <Link to="/">Explore today’s events →</Link>
          </section>
        )}
      </div>
    </main>
  );
};
export default SavedEvents;
