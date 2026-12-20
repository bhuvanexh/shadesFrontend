import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi, errorText } from '../../api/admin';
import { baseApi } from '../../api/base';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';
import AdminState from './AdminState';
import AdminFireflies from './AdminFireflies';

// Moderation (spec §14): reports, people (ban, force-rename, mute), Base chat and fireflies (Phase 41).
// Every action is checked and audit-logged on the server.

const SECTIONS = [
  ['reports', 'Reports'],
  ['people', 'People'],
  ['base', 'Base chat'],
  ['fireflies', 'Fireflies'],
];
const REPORT_STATUS = [
  ['pending', 'Waiting'],
  ['reviewed', 'Reviewed'],
  ['actioned', 'Actioned'],
  ['', 'All'],
];
const TYPE_LABEL = { user: 'Person', base_message: 'Base message', message: 'Chat message' };
const when = (d) =>
  new Date(d).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

const useAct = (keys) => {
  const qc = useQueryClient();
  return async (fn, message) => {
    try {
      const out = await fn();
      keys.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
      if (message) toast.success(message);
      return out;
    } catch (err) {
      toast.error(errorText(err));
      return null;
    }
  };
};

const MuteButtons = ({ userId, act }) => (
  <>
    <button
      type="button"
      onClick={() => act(() => baseApi.mute(userId, '24h'), 'Muted for 24 hours')}
    >
      Mute 24 h
    </button>
    <button type="button" onClick={() => act(() => baseApi.mute(userId, 'permanent'), 'Muted')}>
      Mute
    </button>
    <button type="button" onClick={() => act(() => baseApi.mute(userId, 'off'), 'Unmuted')}>
      Unmute
    </button>
  </>
);

// ── Reports ──────────────────────────────────────────────────────────────────

const Reports = ({ onFindUser }) => {
  const [status, setStatus] = useState('pending');
  const reports = useQuery({
    queryKey: ['admin', 'reports', status],
    queryFn: () => adminApi.reports({ status }),
    placeholderData: (prev) => prev,
  });
  const act = useAct([
    ['admin', 'reports'],
    ['admin', 'base-reported'],
  ]);
  const items = reports.data?.items || [];

  return (
    <>
      <div className="admin-filters" role="group" aria-label="Report status">
        {REPORT_STATUS.map(([id, label]) => (
          <button
            key={id || 'all'}
            type="button"
            className="admin-pill"
            aria-pressed={status === id}
            onClick={() => setStatus(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <AdminState query={reports} isEmpty={!items.length} empty="No reports here. All quiet.">
        <ul className="admin-mod-list">
          {items.map((r) => (
            <li key={r._id}>
              <div className="admin-mod-main">
                <p className="admin-mod-meta">
                  {TYPE_LABEL[r.targetType] || r.targetType} · reported by @
                  {r.reporter || 'deleted'} · {when(r.createdAt)}
                  {r.status !== 'pending' && <span className="admin-status"> {r.status}</span>}
                </p>
                <p className="admin-mod-reason">“{r.reason}”</p>
                {r.target.gone ? (
                  <p className="admin-mod-target">It no longer exists.</p>
                ) : r.target.kind === 'user' ? (
                  <p className="admin-mod-target">
                    @{r.target.username}
                    {r.target.banned ? ' · banned' : ''}
                  </p>
                ) : r.target.kind === 'base_message' ? (
                  <p className="admin-mod-target">
                    @{r.target.username}: “{r.target.text}”{r.target.deleted ? ' · deleted' : ''}
                  </p>
                ) : null}
              </div>
              <div className="admin-actions">
                {r.target.userId && (
                  <button type="button" onClick={() => onFindUser(r.target.username)}>
                    Open person
                  </button>
                )}
                {r.target.kind === 'base_message' && !r.target.deleted && !r.target.gone && (
                  <button
                    type="button"
                    className="admin-cancel"
                    onClick={() => act(() => baseApi.remove(r.target.messageId), 'Message deleted')}
                  >
                    Delete message
                  </button>
                )}
                {r.status !== 'reviewed' && (
                  <button
                    type="button"
                    onClick={() =>
                      act(() => adminApi.setReport(r._id, 'reviewed'), 'Marked reviewed')
                    }
                  >
                    No action needed
                  </button>
                )}
                {r.status !== 'actioned' && (
                  <button
                    type="button"
                    onClick={() =>
                      act(() => adminApi.setReport(r._id, 'actioned'), 'Marked actioned')
                    }
                  >
                    Mark actioned
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </AdminState>
    </>
  );
};

// ── People ───────────────────────────────────────────────────────────────────

const muteLabel = (m) => {
  if (m?.permanent) return 'muted in Base';
  if (m?.until && new Date(m.until) > new Date()) return `muted until ${when(m.until)}`;
  return null;
};

const Person = ({ u, act }) => {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(u.username);
  const [banning, setBanning] = useState(false);
  const [reason, setReason] = useState('');
  const mute = muteLabel(u.baseMute);

  return (
    <li>
      <div className="admin-mod-main">
        <p className="admin-mod-target">
          @{u.username}
          {u.isDemo && <span className="admin-status"> demo</span>}
          {u.role === 'admin' && <span className="admin-status"> admin</span>}
        </p>
        <p className="admin-mod-meta">
          {u.kind === 'guest' ? 'Guest' : 'Google'} · {u.area || 'no area'} · joined{' '}
          {when(u.createdAt)}
          {u.reports ? ` · ${u.reports} report${u.reports === 1 ? '' : 's'}` : ''}
        </p>
        {(u.ban || mute) && (
          <p className="admin-mod-flags">
            {u.ban && (
              <span className="admin-status admin-status--rejected">
                banned {when(u.ban.at)}
                {u.ban.reason ? ` · ${u.ban.reason}` : ''}
              </span>
            )}
            {mute && <span className="admin-status admin-status--draft">{mute}</span>}
          </p>
        )}
        {renaming && (
          <form
            className="admin-inline"
            onSubmit={async (e) => {
              e.preventDefault();
              const out = await act(
                () => adminApi.rename(u._id, name),
                'Renamed; they’ve been told',
              );
              if (out) setRenaming(false);
            }}
          >
            <label>
              New username
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} />
            </label>
            <button type="submit">Save name</button>
            <button type="button" className="admin-cancel" onClick={() => setRenaming(false)}>
              Cancel
            </button>
          </form>
        )}
      </div>
      {u.role !== 'admin' && (
        <div className="admin-actions">
          <button type="button" onClick={() => setRenaming((v) => !v)}>
            Rename
          </button>
          <MuteButtons userId={u._id} act={act} />
          {u.ban ? (
            <button type="button" onClick={() => act(() => adminApi.unban(u._id), 'Unbanned')}>
              Unban
            </button>
          ) : (
            <button type="button" className="admin-cancel" onClick={() => setBanning(true)}>
              Ban
            </button>
          )}
        </div>
      )}
      <ConfirmDialog
        open={banning}
        title={`Ban @${u.username}?`}
        description={
          <>
            They’re signed out at once and can’t sign in again. Their dot, profile and messages are
            hidden, not deleted, so unbanning restores everything.
            <label className="admin-confirm-field">
              Reason (only admins see it)
              <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
            </label>
          </>
        }
        confirmLabel="Ban"
        destructive
        onCancel={() => setBanning(false)}
        onConfirm={async () => {
          await act(() => adminApi.ban(u._id, reason), `@${u.username} is banned`);
          setBanning(false);
        }}
      />
    </li>
  );
};

const People = ({ q, setQ }) => {
  const [filter, setFilter] = useState('');
  const users = useQuery({
    queryKey: ['admin', 'users', q, filter],
    queryFn: () => adminApi.users({ q, filter }),
    placeholderData: (prev) => prev,
  });
  const act = useAct([
    ['admin', 'users'],
    ['admin', 'reports'],
  ]);
  const items = users.data?.items || [];
  return (
    <>
      <div className="admin-filters">
        <label>
          Username starts with
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="riya" />
        </label>
        <label>
          Show
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Everyone</option>
            <option value="banned">Banned</option>
            <option value="muted">Muted in Base</option>
          </select>
        </label>
      </div>
      <AdminState query={users} isEmpty={!items.length} empty="Nobody matches.">
        <ul className="admin-mod-list">
          {items.map((u) => (
            <Person key={u._id} u={u} act={act} />
          ))}
        </ul>
        {users.data?.total > items.length && (
          <p className="admin-note">
            Showing {items.length} of {users.data.total}. Narrow the search to find someone.
          </p>
        )}
      </AdminState>
    </>
  );
};

// ── Base chat ────────────────────────────────────────────────────────────────

const BaseChat = () => {
  const state = useQuery({ queryKey: ['base', 'state'], queryFn: baseApi.state });
  const reported = useQuery({
    queryKey: ['admin', 'base-reported'],
    queryFn: adminApi.baseReported,
  });
  const act = useAct([
    ['admin', 'base-reported'],
    ['base', 'state'],
    ['admin', 'reports'],
  ]);
  const slow = Boolean(state.data?.settings?.slowMode);
  const items = reported.data || [];
  return (
    <>
      <div className="admin-inline">
        <label className="admin-check">
          <input
            type="checkbox"
            checked={slow}
            disabled={!state.data}
            onChange={(e) =>
              act(
                () => baseApi.settings(e.target.checked),
                e.target.checked ? 'Slow mode on' : 'Slow mode off',
              )
            }
          />
          Slow mode (one message per person every {state.data?.settings?.slowModeSeconds || 30} s)
        </label>
      </div>
      <h3 className="admin-subhead">Reported messages</h3>
      <AdminState query={reported} isEmpty={!items.length} empty="No reported messages.">
        <ul className="admin-mod-list">
          {items.map((m) => (
            <li key={m._id}>
              <div className="admin-mod-main">
                <p className="admin-mod-meta">
                  @{m.user?.username} · {when(m.createdAt)} · {m.reports} report
                  {m.reports === 1 ? '' : 's'}
                </p>
                <p className="admin-mod-reason">“{m.text}”</p>
              </div>
              <div className="admin-actions">
                <button
                  type="button"
                  className="admin-cancel"
                  onClick={() => act(() => baseApi.remove(m._id), 'Message deleted')}
                >
                  Delete
                </button>
                {m.user && <MuteButtons userId={m.user._id} act={act} />}
              </div>
            </li>
          ))}
        </ul>
      </AdminState>
    </>
  );
};

const AdminModeration = ({ section, onSection }) => {
  const [q, setQ] = useState('');
  const current = SECTIONS.some(([id]) => id === section) ? section : 'reports';
  return (
    <section className="admin-card admin-wide" aria-labelledby="mod-title">
      <p className="admin-kicker">SAFETY</p>
      <h2 id="mod-title">Moderation</h2>
      <nav className="admin-subtabs" aria-label="Moderation sections">
        {SECTIONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={current === id ? 'page' : undefined}
            onClick={() => onSection(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {current === 'reports' && (
        <Reports
          onFindUser={(username) => {
            setQ(username);
            onSection('people');
          }}
        />
      )}
      {current === 'people' && <People q={q} setQ={setQ} />}
      {current === 'base' && <BaseChat />}
      {current === 'fireflies' && <AdminFireflies />}
    </section>
  );
};

export default AdminModeration;
