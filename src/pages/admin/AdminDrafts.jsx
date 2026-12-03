import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { draftsApi, useAiProviders, useDraftCounts } from '../../api/drafts';
import { useAdminGroups } from '../../api/groups';
import { dayLabel } from '../../events/time';
import EventEditor from './EventEditor';
import { fieldList } from './draftForm';
import { shrinkImage } from './shrinkImage';

// Admin → Drafts (Phase 31): events the AI found in organisers' posts. Nothing is published until
// the admin presses Publish. The draft's metadata (what the AI read, teaser details, evidence) is
// reference only.

const TABS = [
  ['ready', 'Ready'],
  ['incomplete', 'Incomplete'],
  ['duplicates', 'Possible duplicates'],
  ['published', 'Published'],
  ['rejected', 'Rejected'],
];
const REASONS = [
  ['not_event', 'Not an event'],
  ['duplicate', 'Duplicate'],
  ['past', 'Already over'],
  ['wrong', 'Read wrongly'],
  ['other', 'Other'],
];
const OUTCOME_TEXT = {
  recap: 'It looks like a recap of a past event: no draft made.',
  not_event: 'No event found in that post.',
  teaser: 'It mentions an event but gives no details: nothing to draft.',
};
const MAX_SHOTS = 6;

const errorText = (err, fallback) => err?.response?.data?.message || err?.message || fallback;

const when = (f) =>
  f.date
    ? `${dayLabel(f.date)}${f.start ? `, ${f.start}` : ', time not read'}${
        f.recurrence?.weekdays?.length ? ' · repeats' : ''
      }`
    : 'No date read';

/** Paste a post: caption, link, handle, group, screenshots → the AI reads it. */
const NewPost = ({ onRead, onOpen }) => {
  const { data: groups = [] } = useAdminGroups();
  const [form, setForm] = useState({ caption: '', permalink: '', handle: '', group: '' });
  const [shots, setShots] = useState([]);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const addShots = async (files) => {
    const room = MAX_SHOTS - shots.length;
    const list = [...files].slice(0, room);
    if (files.length > room) toast(`Up to ${MAX_SHOTS} screenshots`);
    try {
      const done = await Promise.all(list.map(shrinkImage));
      setShots((s) => [...s, ...done]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.caption.trim() && !shots.length && !form.permalink.trim()) {
      toast.error('Paste the post link, the caption or a screenshot');
      return;
    }
    setBusy(true);
    try {
      const out = await draftsApi.fromPost({
        caption: form.caption.trim(),
        permalink: form.permalink.trim(),
        handle: form.handle.trim(),
        group: form.group || null,
        images: shots.map(({ mimeType, base64 }) => ({ mimeType, base64 })),
      });
      if (out.fetchNote) toast(`Instagram: ${out.fetchNote}. Read what you pasted instead.`);
      if (out.drafts.length)
        toast.success(
          out.drafts.length === 1 ? 'Found 1 event' : `Found ${out.drafts.length} events`,
        );
      else toast(OUTCOME_TEXT[out.post.outcome] || 'No event found in that post.');
      setForm({ caption: '', permalink: '', handle: '', group: '' });
      setShots([]);
      onRead(out);
    } catch (err) {
      const seen = err?.response?.data?.code === 'POST_SEEN' && err.response.data.details?.postId;
      if (seen) {
        // Read before: open its drafts instead.
        const mine = await draftsApi.list({ post: seen }).catch(() => null);
        const first = mine?.items?.[0];
        if (first) {
          toast('Read before: opening its draft');
          onOpen(first._id);
        } else toast('This post was read before and had no events');
      } else toast.error(errorText(err, 'The AI couldn’t read that post'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="admin-draft-new" onSubmit={submit}>
      <label>
        Caption (optional when Instagram is connected: the link brings it)
        <textarea
          rows={5}
          maxLength={5000}
          value={form.caption}
          onChange={set('caption')}
          placeholder="Paste the post's caption"
        />
      </label>
      <div className="admin-inline">
        <label>
          Post link (optional)
          <input
            type="url"
            value={form.permalink}
            onChange={set('permalink')}
            placeholder="https://www.instagram.com/p/…"
          />
        </label>
        <label>
          Instagram handle (optional)
          <input value={form.handle} onChange={set('handle')} placeholder="allthingsfun.in" />
        </label>
      </div>
      <label>
        Organising group (optional; a known handle picks it)
        <select value={form.group} onChange={set('group')}>
          <option value="">From the handle, or none</option>
          {groups
            .filter((g) => g.status === 'active')
            .map((g) => (
              <option key={g._id} value={g._id}>
                {g.emoji} {g.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Screenshots or posters (optional, up to {MAX_SHOTS}; sent to the AI, not kept)
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          disabled={shots.length >= MAX_SHOTS}
          onChange={(e) => {
            addShots(e.target.files);
            e.target.value = '';
          }}
        />
      </label>
      {shots.length > 0 && (
        <ul className="admin-draft-shots">
          {shots.map((s, i) => (
            <li key={s.preview.slice(-40) + i}>
              <img src={s.preview} alt={`Screenshot ${i + 1}`} />
              <button
                type="button"
                aria-label={`Remove screenshot ${i + 1}`}
                onClick={() => setShots((list) => list.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="admin-actions">
        <button type="submit" disabled={busy}>
          {busy ? 'Reading… (usually 3–15 s)' : 'Read with AI'}
        </button>
      </div>
    </form>
  );
};

const RejectForm = ({ onReject, busy }) => {
  const [reason, setReason] = useState('not_event');
  const [note, setNote] = useState('');
  return (
    <form
      className="admin-reject"
      onSubmit={(e) => {
        e.preventDefault();
        onReject({ reason, note: note.trim() });
      }}
    >
      <div className="admin-inline">
        <label>
          Why
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            {REASONS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label>
          Note (optional)
          <input maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
      <div className="admin-actions">
        <button type="submit" disabled={busy}>
          Reject
        </button>
      </div>
    </form>
  );
};

const Flags = ({ meta }) => (
  <>
    {meta.missing?.length > 0 && (
      <p className="admin-draft-flag admin-draft-flag--missing">Missing: {fieldList(meta.missing)}</p>
    )}
    {meta.unsure?.length > 0 && (
      <p className="admin-draft-flag admin-draft-flag--unsure">Unsure: {fieldList(meta.unsure)}</p>
    )}
    {meta.warnings?.map((w) => (
      <p key={w} className="admin-draft-flag admin-draft-flag--unsure">
        {w}
      </p>
    ))}
  </>
);

const Duplicates = ({ list }) =>
  list?.length ? (
    <div className="admin-dupes">
      <strong>Possibly the same as:</strong>
      <ul>
        {list.map((d) => (
          <li key={`${d.kind}-${d.id}`}>
            {d.kind === 'event' ? 'Listed event' : 'Another draft'} “{d.title}”
            {d.start ? `, ${d.start}` : ''}
            {d.venueName ? ` at ${d.venueName}` : ''} ({d.status}
            {d.sameVenue ? ', same venue' : ''})
          </li>
        ))}
      </ul>
    </div>
  ) : null;

/** The post and everything the AI read: reference only. */
const Source = ({ draft, onRerun, busy }) => {
  const qc = useQueryClient();
  const { data: providers = [] } = useAiProviders();
  const [providerId, setProviderId] = useState('');
  // Instagram's image links expire after some days: ask for fresh ones once (Phase 32).
  const [refreshed, setRefreshed] = useState(false);
  const imageFailed = (el) => {
    if (refreshed || !draft.post?._id) {
      el.parentElement.hidden = true;
      return;
    }
    setRefreshed(true);
    draftsApi
      .refreshMedia(draft.post._id)
      .then((r) => {
        if (r.refreshed) qc.invalidateQueries({ queryKey: ['admin', 'drafts', 'one', draft._id] });
        else el.parentElement.hidden = true;
      })
      .catch(() => {
        el.parentElement.hidden = true;
      });
  };
  const post = draft.post || {};
  const { meta } = draft;
  const read = meta.read || {};
  const rows = [
    ['Name', read.title],
    ['Date', read.date],
    ['Time', [read.start_time, read.end_time].filter(Boolean).join(' – ')],
    ['Repeats', [read.repeat, read.until && `until ${read.until}`].filter(Boolean).join(' ')],
    ['Venue', read.venue_name],
    ['Address (as read)', read.address],
    ['Area', [read.area, read.city].filter(Boolean).join(', ')],
    ['Price', read.price_text],
    ['Booking link', read.booking_url],
    ['Type guess', read.type],
    ['How to join', meta.howToJoin],
    ['Teaser', meta.teaserNote],
    ['Evidence', meta.evidence],
  ].filter(([, v]) => v);
  return (
    <section className="admin-card admin-wide admin-draft-source">
      <p className="admin-kicker">SOURCE · REFERENCE ONLY</p>
      <h2>{post.handle ? `@${post.handle}` : 'Pasted post'}</h2>
      <p className="admin-note">
        Read by {meta.provider || 'AI'} ({meta.model}) · {post.imagesSent || 0} image(s) ·{' '}
        {(post.ai?.promptTokens || 0) + (post.ai?.outputTokens || 0)} tokens
        {meta.kind === 'teaser' ? ' · teaser: details are elsewhere' : ''}
        {post.permalink && (
          <>
            {' · '}
            <a href={post.permalink} target="_blank" rel="noreferrer noopener">
              Open the post ↗
            </a>
          </>
        )}
      </p>
      {post.media?.length > 0 && (
        <ul className="admin-draft-shots">
          {post.media.map((m, i) => (
            <li key={m.url}>
              <img
                src={m.url}
                alt={`Post image ${i + 1}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => imageFailed(e.currentTarget)}
              />
            </li>
          ))}
        </ul>
      )}
      <Flags meta={meta} />
      <Duplicates list={meta.duplicates} />
      {rows.length > 0 && (
        <dl className="admin-draft-read">
          {rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {post.caption && (
        <details>
          <summary>Caption</summary>
          <p className="admin-draft-caption">{post.caption}</p>
        </details>
      )}
      {['ready', 'incomplete'].includes(draft.status) && (
        <div className="admin-inline admin-draft-rerun">
          <label>
            Read the post again with
            <select value={providerId} onChange={(e) => setProviderId(e.target.value)}>
              <option value="">Every provider, in order</option>
              {providers
                .filter((p) => p.enabled)
                .map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.label}
                  </option>
                ))}
            </select>
          </label>
          <div className="admin-actions">
            <button
              type="button"
              className="admin-cancel"
              disabled={busy}
              onClick={() => onRerun(providerId || null)}
            >
              Re-run
            </button>
          </div>
          <p className="admin-note">
            Replaces this post’s open drafts. Pasted screenshots aren’t kept, so a re-run reads the
            caption only.
          </p>
        </div>
      )}
    </section>
  );
};

const DraftDetail = ({ id, onBack }) => {
  const qc = useQueryClient();
  const draft = useQuery({ queryKey: ['admin', 'drafts', 'one', id], queryFn: () => draftsApi.get(id) });
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'drafts'] });
  const act = async (fn, msg, back = false) => {
    setBusy(true);
    try {
      await fn();
      toast.success(msg);
      refresh();
      if (back) onBack();
    } catch (err) {
      toast.error(errorText(err, 'That didn’t work'));
    } finally {
      setBusy(false);
    }
  };
  if (draft.isLoading) return <section className="admin-card admin-wide">Loading…</section>;
  if (draft.isError || !draft.data)
    return (
      <section className="admin-card admin-wide">
        <p>That draft couldn’t be loaded.</p>
        <button type="button" onClick={onBack}>
          Back to drafts
        </button>
      </section>
    );
  const d = draft.data;
  const open = ['ready', 'incomplete'].includes(d.status);
  return (
    <>
      <div className="admin-card admin-wide admin-actions admin-draft-nav">
        <button type="button" className="admin-cancel" onClick={onBack}>
          ← All drafts
        </button>
        {open && (
          <button type="button" className="admin-cancel" onClick={() => setRejecting((r) => !r)}>
            Reject…
          </button>
        )}
        {d.status === 'rejected' && (
          <button
            type="button"
            className="admin-cancel"
            disabled={busy}
            onClick={() => act(() => draftsApi.restore(id), 'Back in the inbox')}
          >
            Restore
          </button>
        )}
      </div>
      {rejecting && open && (
        <section className="admin-card admin-wide">
          <RejectForm
            busy={busy}
            onReject={(body) => act(() => draftsApi.reject(id, body), 'Rejected', true)}
          />
        </section>
      )}
      <Source
        draft={d}
        busy={busy}
        onRerun={(providerId) =>
          act(async () => {
            const out = await draftsApi.rerun(d.post._id, { providerId });
            if (!out.drafts.length) throw new Error(OUTCOME_TEXT[out.post.outcome] || 'No event found this time');
          }, 'Read again: see the drafts list', true)
        }
      />
      {open ? (
        <EventEditor key={d.updatedAt} draft={d} onDone={onBack} />
      ) : (
        <section className="admin-card admin-wide">
          <p>
            This draft is {d.status}
            {d.rejectReason ? ` (${REASONS.find(([v]) => v === d.rejectReason)?.[1] || d.rejectReason})` : ''}
            {d.rejectNote ? `: ${d.rejectNote}` : ''}.
          </p>
        </section>
      )}
    </>
  );
};

const DraftRow = ({ draft, onOpen }) => {
  const qc = useQueryClient();
  const f = draft.fields;
  const open = ['ready', 'incomplete'].includes(draft.status);
  const [rejecting, setRejecting] = useState(false);
  const [busy, setBusy] = useState(false);
  // Reject straight from the list (Phase 34), without opening the draft.
  const reject = async (body) => {
    setBusy(true);
    try {
      await draftsApi.reject(draft._id, body);
      toast.success(`Rejected “${f.title || 'draft'}”`);
      qc.invalidateQueries({ queryKey: ['admin', 'drafts'] });
    } catch (err) {
      toast.error(errorText(err, 'Couldn’t reject it'));
      setBusy(false);
    }
  };
  return (
    <article className="admin-queue-item admin-draft-row" data-status={draft.status}>
      <header>
        <strong>{f.title || 'Untitled event'}</strong>
        <span>
          {when(f)} · {f.venueName || 'no venue read'}
          {f.area ? `, ${f.area}` : ''}
        </span>
        <span>
          {draft.post?.handle ? `@${draft.post.handle}` : 'pasted post'}
          {f.group?.name ? ` · ${f.group.emoji} ${f.group.name}` : ''}
          {f.type?.name ? ` · ${f.type.emoji} ${f.type.name}` : ''}
          {draft.meta.kind === 'teaser' ? ' · teaser' : ''}
          {draft.meta.place ? ` · spot: ${draft.meta.place.source} (${draft.meta.place.confidence})` : ''}
        </span>
      </header>
      <Flags meta={{ ...draft.meta, warnings: draft.meta.warnings?.slice(0, 2) }} />
      {draft.meta.duplicates?.length > 0 && (
        <p className="admin-draft-flag admin-draft-flag--unsure">
          Possibly the same as “{draft.meta.duplicates[0].title}”
        </p>
      )}
      <div className="admin-actions">
        <button type="button" onClick={() => onOpen(draft._id)}>
          {open ? 'Review' : 'Open'}
        </button>
        {open && (
          <button
            type="button"
            className="admin-cancel"
            aria-expanded={rejecting}
            onClick={() => setRejecting((r) => !r)}
          >
            {rejecting ? 'Keep it' : 'Reject…'}
          </button>
        )}
        {draft.post?.permalink && (
          <a href={draft.post.permalink} target="_blank" rel="noreferrer noopener">
            Post ↗
          </a>
        )}
      </div>
      {rejecting && open && <RejectForm busy={busy} onReject={reject} />}
    </article>
  );
};

const AdminDrafts = ({ draftId, onOpen, onBack }) => {
  const qc = useQueryClient();
  const [tab, setTab] = useState('ready');
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const counts = useDraftCounts();
  const list = useQuery({
    queryKey: ['admin', 'drafts', 'list', tab, page],
    queryFn: () => draftsApi.list({ tab, page }),
    enabled: !draftId,
  });

  if (draftId) return <DraftDetail id={draftId} onBack={onBack} />;

  const c = counts.data || {};
  const items = list.data?.items || [];
  const pages = list.data ? Math.ceil(list.data.total / list.data.pageSize) : 1;
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">AI DRAFTS</p>
      <h2>Events found in posts</h2>
      <p className="admin-note">
        Nothing goes live until you publish it. Check the date, time and spot against the post.
      </p>
      <div className="admin-actions">
        <button type="button" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
          {adding ? 'Close' : '+ New draft from a post'}
        </button>
      </div>
      {adding && (
        <NewPost
          onOpen={onOpen}
          onRead={(out) => {
            const first = out.drafts[0];
            if (first) {
              setTab(first.meta?.duplicates?.length ? 'duplicates' : first.status);
              setAdding(false);
            }
            setPage(1);
            qc.invalidateQueries({ queryKey: ['admin', 'drafts'] });
          }}
        />
      )}
      <nav className="admin-subtabs" aria-label="Draft lists">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => {
              setTab(id);
              setPage(1);
            }}
          >
            {label}
            {c[id] ? ` (${c[id]})` : ''}
          </button>
        ))}
      </nav>
      {list.isLoading ? (
        <p>Loading…</p>
      ) : list.isError ? (
        <p className="admin-error">{errorText(list.error, 'Drafts couldn’t be loaded')}</p>
      ) : items.length ? (
        <div className="admin-queue">
          {items.map((d) => (
            <DraftRow key={d._id} draft={d} onOpen={onOpen} />
          ))}
        </div>
      ) : (
        <p className="admin-empty">
          {tab === 'ready'
            ? 'No drafts ready. Paste a post with “New draft from a post”.'
            : 'Nothing here.'}
        </p>
      )}
      {pages > 1 && (
        <div className="admin-pager">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            ← Newer
          </button>
          <span>
            {page} / {pages}
          </span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
            Older →
          </button>
        </div>
      )}
    </section>
  );
};

export default AdminDrafts;
