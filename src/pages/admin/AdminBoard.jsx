import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import AdminState from './AdminState';

const SHADE_LABEL = { music: 'Music', film: 'Film', books: 'Books' };
const STATUS_LABEL = {
  draft: 'Waiting',
  published: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};
// Set at build time to Umami's share link (or dashboard) for this website; empty hides the link.
const VISITORS_URL = import.meta.env.VITE_ANALYTICS_DASHBOARD_URL || '';
const fmt = (n) => (n ?? 0).toLocaleString('en-IN');
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');

const Stat = ({ label, value, week, note }) => (
  <div className="admin-stat">
    <dt>{label}</dt>
    <dd>
      <strong>{fmt(value)}</strong>
      {week !== undefined && <span className="admin-stat-week">+{fmt(week)} this week</span>}
      {note && <span className="admin-stat-note">{note}</span>}
    </dd>
  </div>
);

/** Launch board (spec §14): the numbers to watch during launch. Refreshes every minute. */
const AdminBoard = () => {
  const [demo, setDemo] = useState(false);
  const board = useQuery({
    queryKey: ['admin', 'board', demo],
    queryFn: () => adminApi.board({ demo }),
    refetchInterval: 60_000,
    placeholderData: (prev) => prev,
  });
  const d = board.data;

  return (
    <section className="admin-card admin-wide" aria-labelledby="board-title">
      <div className="admin-row-head">
        <div>
          <p className="admin-kicker">LAUNCH</p>
          <h2 id="board-title">Launch board</h2>
        </div>
        {import.meta.env.DEV && (
          <label className="admin-check">
            <input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} />
            Include demo users (development only)
          </label>
        )}
      </div>
      <AdminState query={board} rows={6}>
        {d && (
          <>
            {VISITORS_URL && (
              <p className="admin-note">
                Visitors, devices and countries:{' '}
                <a href={VISITORS_URL} target="_blank" rel="noopener noreferrer">
                  open the visitor stats ↗
                </a>
              </p>
            )}

            <dl className="admin-stats">
              <Stat label="Dots lit" value={d.dots.total} week={d.dots.week} />
              <Stat label="Founding dots" value={d.founding.total} note={`of ${d.founding.max}`} />
              <Stat
                label="Google accounts"
                value={d.accounts.google.total}
                week={d.accounts.google.week}
              />
              <Stat label="Guests" value={d.accounts.guests.total} week={d.accounts.guests.week} />
            </dl>

            <h3 className="admin-subhead">Users per shade</h3>
            <dl className="admin-stats">
              {Object.entries(d.shades).map(([id, s]) => (
                <Stat key={id} label={SHADE_LABEL[id] || id} value={s.total} week={s.week} />
              ))}
            </dl>

            <h3 className="admin-subhead">Interlinked tests</h3>
            <dl className="admin-stats">
              <Stat
                label="Created"
                value={d.interlinked.created.total}
                week={d.interlinked.created.week}
              />
              <Stat label="Opened" value={d.interlinked.opened.total} />
              <Stat
                label="Completed"
                value={d.interlinked.completed.total}
                week={d.interlinked.completed.week}
                note={`${pct(d.interlinked.completed.total, d.interlinked.opened.total)} of opens`}
              />
            </dl>

            <h3 className="admin-subhead">Fist bumps</h3>
            <dl className="admin-stats">
              <Stat label="Sent" value={d.fistBumps.sent.total} week={d.fistBumps.sent.week} />
              <Stat
                label="Accepted"
                value={d.fistBumps.accepted.total}
                week={d.fistBumps.accepted.week}
                note={`${pct(d.fistBumps.accepted.total, d.fistBumps.sent.total)} of sent`}
              />
            </dl>

            <h3 className="admin-subhead">Event submissions</h3>
            <dl className="admin-stats">
              <Stat label="Submitted" value={d.submissions.total} week={d.submissions.week} />
              {Object.entries(STATUS_LABEL).map(([status, label]) =>
                d.submissions.byStatus[status] ? (
                  <Stat key={status} label={label} value={d.submissions.byStatus[status].total} />
                ) : null,
              )}
            </dl>
            <p className="admin-note">
              Updated{' '}
              {new Date(d.generatedAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })}{' '}
              IST{d.includesDemo ? ' · includes demo users' : ''}. Weekly figures are the last 7
              days.
            </p>
          </>
        )}
      </AdminState>
    </section>
  );
};

export default AdminBoard;
