import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { firefliesApi } from '../../api/fireflies';

// Admin → Moderation → Fireflies (Phase 41): fireflies are not moderated before they fly (owner),
// but an admin can hide one, and restore one that reports hid (3 phones hide it automatically).

const FILTERS = [
  ['', 'All'],
  ['true', 'Hidden'],
  ['false', 'Flying'],
];
const when = (d) =>
  new Date(d).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
const signedBy = (f) =>
  f.signature === 'user'
    ? `@${f.username}`
    : f.signature === 'nickname'
      ? `“${f.nickname}”`
      : 'anonymous';

const AdminFireflies = () => {
  const qc = useQueryClient();
  const [hidden, setHidden] = useState('');
  const params = hidden ? { hidden } : {};
  const { data = [], isPending } = useQuery({
    queryKey: ['admin', 'fireflies', params],
    queryFn: () => firefliesApi.adminAll(params),
  });
  const toggle = async (f) => {
    try {
      await firefliesApi.adminHide(f.id, !f.hidden);
      qc.invalidateQueries({ queryKey: ['admin', 'fireflies'] });
      qc.invalidateQueries({ queryKey: ['fireflies'] });
      toast.success(f.hidden ? 'Back in the sky' : 'Hidden');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    }
  };
  return (
    <>
      <p className="admin-note">
        Anyone can release a firefly; they aren’t reviewed first. Three reports from different
        phones hide one automatically. The newest 200 are listed.
      </p>
      <div className="admin-subtabs" role="group" aria-label="Show">
        {FILTERS.map(([id, label]) => (
          <button
            key={id || 'all'}
            type="button"
            className="admin-pill"
            aria-pressed={hidden === id}
            onClick={() => setHidden(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {isPending ? (
        <div className="admin-skeleton" />
      ) : !data.length ? (
        <p className="admin-empty">No fireflies here.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Carries</th>
                <th>Note</th>
                <th>Signed</th>
                <th>Catches</th>
                <th>Reports</th>
                <th>Released</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((f) => (
                <tr key={f.id}>
                  <td>
                    {f.title} <span className="admin-note">({f.kind})</span>
                  </td>
                  <td>{f.note || '—'}</td>
                  <td>{signedBy(f)}</td>
                  <td>{f.catches}</td>
                  <td>{f.reports}</td>
                  <td>{when(f.createdAt)}</td>
                  <td>
                    <button type="button" className="btn-secondary" onClick={() => toggle(f)}>
                      {f.hidden
                        ? f.hiddenReason === 'reports'
                          ? 'Restore (hid by reports)'
                          : 'Restore'
                        : 'Hide'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default AdminFireflies;
