import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { eventsApi } from '../../api/events';
import AdminBoard from './AdminBoard';
import AdminEvents from './AdminEvents';
import EventEditor from './EventEditor';
import AdminQueue from './AdminQueue';
import AdminModeration from './AdminModeration';
import AdminCharts from './AdminCharts';
import AdminTypes from './AdminTypes';
import AdminGroups from './AdminGroups';
import AdminVenues from './AdminVenues';
import AdminAudit from './AdminAudit';
import AdminCatalogue from './AdminCatalogue';
import AdminDrafts from './AdminDrafts';
import AdminAi from './AdminAi';
import AdminRewind from './AdminRewind';
import { useDraftCounts } from '../../api/drafts';
import OfflineBanner from '../../components/feedback/OfflineBanner';
import './admin.css';

// Admin console (spec §14): launch board, events, the submissions queue, AI drafts (Phase 31),
// moderation, Delhi's shade charts, event types, saved venues, the music catalogue, AI providers
// and the audit log. The tab lives in the URL (?tab=…)
// so email links can open the queue directly.
const TABS = [
  ['board', 'Launch board'],
  ['events', 'Events'],
  ['editor', 'Add an event'],
  ['queue', 'Queue'],
  ['drafts', 'Drafts'],
  ['moderation', 'Moderation'],
  ['charts', 'Charts'],
  ['groups', 'Groups'],
  ['types', 'Event types'],
  ['venues', 'Places'],
  ['catalogue', 'Catalogue'],
  ['rewind', 'Rewind'],
  ['ai', 'AI'],
  ['audit', 'Audit log'],
];

const Admin = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([id]) => id === params.get('tab')) ? params.get('tab') : 'board';
  const editId = params.get('id');
  const approveId = params.get('approve');
  const queue = useQuery({ queryKey: ['admin', 'queue'], queryFn: eventsApi.queue });
  const drafts = useDraftCounts();
  const draftId = params.get('draft');
  const go = (next, extra = {}) => setParams({ tab: next, ...extra });

  return (
    <main className="admin-page">
      <OfflineBanner />
      <header>
        <Link to="/" aria-label="Back to the map">
          ← Back to the map
        </Link>
        <div>
          <p>SHADES · ADMIN</p>
          <h1>Keep Delhi lit.</h1>
          <span>Launch numbers, moderation and the city calendar.</span>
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
              <span className="admin-badge" aria-label={`${queue.data.length} waiting`}>
                {queue.data.length}
              </span>
            ) : null}
            {id === 'drafts' && drafts.data?.open ? (
              <span className="admin-badge" aria-label={`${drafts.data.open} drafts waiting`}>
                {drafts.data.open}
              </span>
            ) : null}
          </button>
        ))}
      </nav>
      {tab === 'board' && <AdminBoard />}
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
      {tab === 'drafts' && (
        <AdminDrafts
          key={draftId || 'list'}
          draftId={draftId}
          onOpen={(id) => go('drafts', { draft: id })}
          onBack={() => go('drafts')}
        />
      )}
      {tab === 'moderation' && (
        <AdminModeration
          section={params.get('section')}
          onSection={(section) => go('moderation', { section })}
        />
      )}
      {tab === 'charts' && <AdminCharts />}
      {tab === 'groups' && <AdminGroups />}
      {tab === 'types' && <AdminTypes />}
      {tab === 'venues' && <AdminVenues />}
      {tab === 'catalogue' && <AdminCatalogue />}
      {tab === 'rewind' && <AdminRewind />}
      {tab === 'ai' && <AdminAi />}
      {tab === 'audit' && <AdminAudit />}
    </main>
  );
};

export default Admin;
