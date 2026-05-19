import { useState } from 'react';
import clsx from 'clsx';
import {
  useIncomingConnections,
  useOutgoingConnections,
  useAcceptConnection,
  useDeclineConnection,
  useRevokeConnection,
} from '../../api/connections';
import Loader from '../../components/feedback/Loader';
import EmptyState from '../../components/feedback/EmptyState';
import ErrorState from '../../components/feedback/ErrorState';
import ConnectionRequestCard from './components/ConnectionRequestCard';
import { Inbox, Send } from 'lucide-react';

const Tab = ({ active, onClick, icon: Icon, label, count }) => (
  <button
    type="button"
    onClick={onClick}
    className={clsx(
      'inline-flex items-center gap-2 px-4 py-2 rounded-pill text-sm font-medium transition-colors',
      active ? 'bg-periwinkle-400 text-white' : 'bg-cream-100 text-slate-600 hover:bg-cream-200',
    )}
  >
    <Icon className="w-4 h-4" />
    {label}
    {count != null && (
      <span className={clsx('text-xs', active ? 'text-white/80' : 'text-slate-400')}>
        {count}
      </span>
    )}
  </button>
);

const Connections = () => {
  const [tab, setTab] = useState('incoming');
  const incoming = useIncomingConnections();
  const outgoing = useOutgoingConnections();
  const accept = useAcceptConnection();
  const decline = useDeclineConnection();
  const revoke = useRevokeConnection();

  const active = tab === 'incoming' ? incoming : outgoing;
  const items = active.data || [];

  return (
    <div className="max-w-2xl mx-auto pt-24 pb-12 px-4 space-y-4">
      <h1 className="text-2xl font-semibold text-slate-800">Connections</h1>
      <div className="flex gap-2">
        <Tab
          active={tab === 'incoming'}
          onClick={() => setTab('incoming')}
          icon={Inbox}
          label="Incoming"
          count={incoming.data?.length}
        />
        <Tab
          active={tab === 'outgoing'}
          onClick={() => setTab('outgoing')}
          icon={Send}
          label="Outgoing"
          count={outgoing.data?.length}
        />
      </div>

      {active.isLoading && (
        <div className="py-12 flex justify-center">
          <Loader />
        </div>
      )}
      {active.isError && <ErrorState onRetry={active.refetch} />}
      {!active.isLoading && !active.isError && items.length === 0 && (
        <EmptyState
          title={tab === 'incoming' ? 'No incoming requests' : 'No outgoing requests'}
          description={
            tab === 'incoming'
              ? 'When someone wants to connect, they show up here.'
              : 'Send a connection from someone’s profile and it appears here.'
          }
        />
      )}

      <ul className="space-y-2">
        {items.map((req) => (
          <li key={req._id}>
            <ConnectionRequestCard
              request={req}
              direction={tab}
              onAccept={(id) => accept.mutate(id)}
              onDecline={(id) => decline.mutate(id)}
              onRevoke={(id) => revoke.mutate(id)}
              loading={accept.isPending || decline.isPending || revoke.isPending}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default Connections;
