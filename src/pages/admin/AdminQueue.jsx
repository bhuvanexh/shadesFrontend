import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { eventsApi } from '../../api/events';
import { dayKey, dayLabel } from '../../events/time';
import { formatClock } from '../../events/scrub';
import { DuplicateList } from './Duplicates';

const price = (p) =>
  p?.note
    ? p.note.length > 24
      ? `${p.note.slice(0, 23)}…`
      : p.note
    : p?.kind === 'free'
    ? 'Free'
    : p?.kind === 'paid'
      ? p.amountInr
        ? `₹${p.amountInr}`
        : 'Paid'
      : '—';

const QueueItem = ({ item, onEdit, onDone }) => {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const act = async (fn, msg) => {
    setBusy(true);
    try {
      await fn();
      toast.success(msg);
      onDone();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="admin-queue-item">
      <header>
        <strong>{item.title}</strong>
        <span>
          {item.type?.emoji} {item.type?.name} · {dayLabel(dayKey(item.startsAt))},{' '}
          {formatClock(new Date(item.startsAt))}–{formatClock(new Date(item.endsAt))}
        </span>
        <span>
          {item.venueName}, {item.area} · {price(item.price)} · from @
          {item.submittedBy?.username || 'deleted account'}
        </span>
      </header>
      {item.description && <p>{item.description}</p>}
      {item.submitterNote && <p className="admin-note">Note: “{item.submitterNote}”</p>}
      {item.group && (
        <div className="admin-note admin-queue-group">
          {item.group.status === 'pending' ? (
            <>
              <strong>
                New organising group: {item.group.emoji} {item.group.name}
              </strong>{' '}
              (goes live if you approve this event)
              {item.group.description && <span> · {item.group.description}</span>}
              {item.group.links?.instagram && (
                <span> · Instagram @{item.group.links.instagram}</span>
              )}
              {item.group.links?.whatsapp && (
                <span>
                  {' '}
                  ·{' '}
                  <a href={item.group.links.whatsapp} target="_blank" rel="noreferrer noopener">
                    WhatsApp ↗
                  </a>
                </span>
              )}
              {item.group.links?.website && (
                <span>
                  {' '}
                  ·{' '}
                  <a href={item.group.links.website} target="_blank" rel="noreferrer noopener">
                    Website ↗
                  </a>
                </span>
              )}
            </>
          ) : (
            <>
              Organising group: {item.group.emoji} {item.group.name}
            </>
          )}
        </div>
      )}
      {item.sourceUrl && (
        <a href={item.sourceUrl} target="_blank" rel="noreferrer noopener">
          Check the source ↗
        </a>
      )}
      <DuplicateList duplicates={item.duplicates} />
      {rejecting ? (
        <form
          className="admin-reject"
          onSubmit={(e) => {
            e.preventDefault();
            act(
              () => eventsApi.reject(item._id, reason.trim()),
              'Rejected. The submitter has been told.',
            );
          }}
        >
          <label>
            Reason (the submitter sees this)
            <textarea
              required
              minLength={3}
              maxLength={300}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <div className="admin-actions">
            <button type="submit" disabled={busy}>
              Reject
            </button>
            <button type="button" className="admin-cancel" onClick={() => setRejecting(false)}>
              Back
            </button>
          </div>
        </form>
      ) : (
        <div className="admin-actions">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              act(
                () => eventsApi.approve(item._id),
                'Approved and on the map. The submitter has been told.',
              )
            }
          >
            Approve
          </button>
          <button type="button" className="admin-cancel" onClick={() => onEdit(item._id)}>
            Edit, then approve
          </button>
          <button type="button" className="admin-cancel" onClick={() => setRejecting(true)}>
            Reject…
          </button>
        </div>
      )}
    </article>
  );
};

/** Submissions waiting for review, oldest first, with duplicate warnings (spec §13, §14). */
const AdminQueue = ({ queue, onEdit }) => {
  const qc = useQueryClient();
  const items = queue.data || [];
  const done = () => {
    qc.invalidateQueries({ queryKey: ['admin'] });
    qc.invalidateQueries({ queryKey: ['events'] });
  };
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">QUEUE</p>
      <h2>Submissions</h2>
      {queue.isLoading ? (
        <p>Loading…</p>
      ) : items.length ? (
        <div className="admin-queue">
          {items.map((item) => (
            <QueueItem key={item._id} item={item} onEdit={onEdit} onDone={done} />
          ))}
        </div>
      ) : (
        <p>Nothing waiting. New submissions appear here and in your notifications.</p>
      )}
    </section>
  );
};

export default AdminQueue;
