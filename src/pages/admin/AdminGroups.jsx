import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAdminGroups, useSaveGroup } from '../../api/groups';
import { instagramApi } from '../../api/drafts';
import GroupFields from './GroupFields';
import AdminGroupDrafts from './AdminGroupDrafts';

const EMPTY = {
  name: '',
  emoji: '✨',
  color: '#ffb547',
  description: '',
  links: { instagram: '', whatsapp: '', website: '' },
};
const STATUS = {
  active: 'Live',
  pending: 'Suggested · goes live with its event',
  rejected: 'Rejected with its event',
  hidden: 'Hidden',
};

/**
 * Organising groups (Phase 11): the communities behind events. Admins create and edit them; a
 * submitter's suggested group shows here as pending and goes live when its event is approved.
 */
const AdminGroups = () => {
  const { data: groups = [], isPending } = useAdminGroups();
  const save = useSaveGroup();
  const [open, setOpen] = useState(null); // id being edited
  const [draft, setDraft] = useState(null);
  const [next, setNext] = useState(EMPTY);

  const run = async (body, after) => {
    try {
      const saved = await save.mutateAsync(body);
      after?.();
      // Phase 32: a new group with an Instagram handle can be scanned for events straight away.
      if (!body.id && saved?.links?.instagram && saved.status === 'active') {
        if (
          window.confirm(
            `Scan @${saved.links.instagram}'s posts for events now? (pinned posts and the last 5)`,
          )
        ) {
          try {
            await instagramApi.scan(saved._id);
            toast.success('Scanning: new drafts appear in Drafts in a minute or two');
          } catch (e) {
            toast.error(e?.response?.data?.message || 'Couldn’t start the scan');
          }
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    }
  };

  return (
    <>
      <AdminGroupDrafts />
      <section className="admin-card admin-wide">
        <p className="admin-kicker">COMMUNITIES</p>
        <h2>Organising groups</h2>
        <p>
          The groups behind events: their page lists everything they host, with their Instagram,
          WhatsApp and website. Pick a group on each event in the editor.
        </p>
        {isPending ? (
          <p>Loading…</p>
        ) : (
          <ul className="admin-group-list">
            {groups.map((g) => (
              <li key={g._id} className="admin-group-row" data-status={g.status}>
                <div className="admin-group-summary">
                  <span
                    className="admin-group-emoji"
                    style={{ background: g.color }}
                    aria-hidden="true"
                  >
                    {g.emoji}
                  </span>
                  <span>
                    <strong>{g.name}</strong>
                    <small>
                      /g/{g.slug} · {g.eventCount} {g.eventCount === 1 ? 'event' : 'events'} ·{' '}
                      {STATUS[g.status] || g.status}
                    </small>
                  </span>
                  <span className="admin-group-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(open === g._id ? null : g._id);
                        setDraft({
                          name: g.name,
                          emoji: g.emoji,
                          color: g.color,
                          description: g.description,
                          links: { ...EMPTY.links, ...g.links },
                        });
                      }}
                    >
                      {open === g._id ? 'Close' : 'Edit'}
                    </button>
                    {(g.status === 'active' || g.status === 'hidden') && (
                      <button
                        type="button"
                        className="admin-archive"
                        onClick={() =>
                          run({ id: g._id, status: g.status === 'active' ? 'hidden' : 'active' })
                        }
                      >
                        {g.status === 'active' ? 'Hide' : 'Show'}
                      </button>
                    )}
                  </span>
                </div>
                {open === g._id && draft && (
                  <form
                    className="admin-group-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run({ id: g._id, ...draft }, () => setOpen(null));
                    }}
                  >
                    <GroupFields value={draft} onChange={setDraft} />
                    <button type="submit" disabled={save.isPending}>
                      Save group
                    </button>
                  </form>
                )}
              </li>
            ))}
            {!groups.length && <li>No groups yet.</li>}
          </ul>
        )}
        <form
          className="admin-group-form"
          onSubmit={(e) => {
            e.preventDefault();
            run(next, () => setNext(EMPTY));
          }}
        >
          <h3>Add a group</h3>
          <GroupFields value={next} onChange={setNext} />
          <button type="submit" disabled={save.isPending}>
            Add group
          </button>
        </form>
      </section>
    </>
  );
};

export default AdminGroups;
