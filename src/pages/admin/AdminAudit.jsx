import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import AdminState from './AdminState';

const when = (d) =>
  new Date(d).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  });

const summaryText = (summary) => {
  const entries = Object.entries(summary || {});
  if (!entries.length) return '';
  return entries
    .map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(' · ');
};

/** Audit log (spec §14): every admin change, newest first. Kept forever. */
const AdminAudit = () => {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const audit = useQuery({
    queryKey: ['admin', 'audit', q, page],
    queryFn: () => adminApi.audit({ q, page }),
    placeholderData: (prev) => prev,
  });
  const items = audit.data?.items || [];
  const pages = audit.data ? Math.max(1, Math.ceil(audit.data.total / audit.data.pageSize)) : 1;

  return (
    <section className="admin-card admin-wide" aria-labelledby="audit-title">
      <p className="admin-kicker">RECORD</p>
      <h2 id="audit-title">Audit log</h2>
      <p>Every change made by an admin, from this console or the command line.</p>
      <label className="admin-filters">
        Search actions or an id
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          placeholder="ban, approve, events…"
        />
      </label>
      <AdminState query={audit} isEmpty={!items.length} empty="Nothing recorded yet.">
        <div className="admin-table-wrap" tabIndex={0} role="region" aria-label="Audit entries">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">When (IST)</th>
                <th scope="col">Who</th>
                <th scope="col">Action</th>
                <th scope="col">Target</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a._id}>
                  <td>{when(a.at)}</td>
                  <td>{a.actor ? `@${a.actor}` : a.via === 'cli' ? 'command line' : '—'}</td>
                  <td>
                    <code>{a.action}</code>
                  </td>
                  <td>
                    <code>{a.targetId || '—'}</code>
                  </td>
                  <td className="admin-table-details">{summaryText(a.summary)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="admin-pager">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Newer
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
              Older
            </button>
          </div>
        )}
      </AdminState>
    </section>
  );
};

export default AdminAudit;
