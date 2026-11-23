import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { eventsApi } from '../../api/events';
import AdminEvents from './AdminEvents';
import EventEditor from './EventEditor';
import AdminQueue from './AdminQueue';
import AdminTypes from './AdminTypes';
import AdminVenues from './AdminVenues';
import './admin.css';

// Admin console (spec §14): events, the submissions queue, event types and saved venues.
// The tab lives in the URL (?tab=…) so email links can open the queue directly.
const TABS = [
  ['events', 'Events'],
  ['editor', 'Add an event'],
  ['queue', 'Queue'],
  ['types', 'Event types'],
  ['venues', 'Venues'],
];

const Admin = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([id]) => id === params.get('tab')) ? params.get('tab') : 'events';
  const editId = params.get('id');
  const approveId = params.get('approve');
  const queue = useQuery({ queryKey: ['admin', 'queue'], queryFn: eventsApi.queue });
  const go = (next, extra = {}) => setParams({ tab: next, ...extra });

  return (
    <main className="admin-page">
      <header>
        <Link to="/?mode=events" aria-label="Back to the map">
          ← Back to the map
        </Link>
        <div>
          <p>SHADES · ADMIN</p>
          <h1>Make a plan happen.</h1>
          <span>Keep the city calendar warm, useful, and up to date.</span>
        </div>
      </header>
      <nav className="admin-tabs" aria-label="Admin sections">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => go(id)}
          >
            {id === 'editor' && editId ? 'Edit event' : label}
            {id === 'queue' && queue.data?.length ? (
              <span className="admin-badge">{queue.data.length}</span>
            ) : null}
          </button>
        ))}
      </nav>
      {tab === 'events' && (
        <AdminEvents onEdit={(id) => go('editor', { id })} onCreate={() => go('editor')} />
      )}
      {tab === 'editor' && (
        <EventEditor
          key={editId || approveId || 'new'}
          id={editId || approveId}
          approving={Boolean(approveId)}
          onDone={() => go(approveId ? 'queue' : 'events')}
        />
      )}
      {tab === 'queue' && (
        <AdminQueue queue={queue} onEdit={(id) => go('editor', { approve: id })} />
      )}
      {tab === 'types' && <AdminTypes />}
      {tab === 'venues' && <AdminVenues />}
    </main>
  );
};

export default Admin;
