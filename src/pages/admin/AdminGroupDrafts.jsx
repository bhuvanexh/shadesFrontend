import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { groupDraftsApi, instagramApi } from '../../api/drafts';
import GroupFields from './GroupFields';

// Admin → Groups (Phase 33): draft a group from its Instagram account, review it, create it; and
// "Groups you might add": accounts tagged in posts we read, at least twice.

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

const askToScan = async (group) => {
  if (!group?.links?.instagram || group.status !== 'active') return;
  if (!window.confirm(`Scan @${group.links.instagram}'s posts for events now? (its last 5 posts)`))
    return;
  try {
    await instagramApi.scan(group._id);
    toast.success('Scanning: new drafts appear in Drafts in a minute or two');
  } catch (err) {
    toast.error(errorText(err, 'Couldn’t start the scan'));
  }
};

const DraftCard = ({ draft, onDone }) => {
  const [value, setValue] = useState(draft.fields);
  const [useLogo, setUseLogo] = useState(true);
  const [busy, setBusy] = useState(false);
  const { meta } = draft;
  const p = meta.profile || {};
  const act = async (fn, msg) => {
    setBusy(true);
    try {
      const out = await fn();
      if (msg) toast.success(msg);
      onDone();
      return out;
    } catch (err) {
      toast.error(errorText(err, 'That didn’t work'));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="admin-queue-item admin-group-draft">
      <div className="admin-group-draft-source">
        {p.picture && (
          <img
            src={p.picture}
            alt=""
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
          />
        )}
        <div>
          <strong>
            {p.name || draft.handle} ·{' '}
            <a
              href={`https://www.instagram.com/${draft.handle}/`}
              target="_blank"
              rel="noreferrer noopener"
            >
              @{draft.handle} ↗
            </a>
          </strong>
          <span>
            {p.followers != null
              ? `${Number(p.followers).toLocaleString('en-IN')} followers · `
              : ''}
            read {meta.postsRead} posts and {meta.imagesSent} images · {meta.provider}
          </span>
          {p.biography && <p className="admin-draft-caption">{p.biography}</p>}
        </div>
      </div>
      {meta.warnings?.map((w) => (
        <p key={w} className="admin-draft-flag admin-draft-flag--unsure">
          {w}
        </p>
      ))}
      <dl className="admin-draft-read">
        {meta.kind && (
          <div>
            <dt>Kind</dt>
            <dd>{meta.kind}</dd>
          </div>
        )}
        {meta.sessions?.length > 0 && (
          <div>
            <dt>Regular sessions</dt>
            <dd>{meta.sessions.join(' · ')}</dd>
          </div>
        )}
        {meta.areas?.length > 0 && (
          <div>
            <dt>Areas</dt>
            <dd>{meta.areas.join(', ')}</dd>
          </div>
        )}
        {meta.evidence && (
          <div>
            <dt>Evidence</dt>
            <dd>{meta.evidence}</dd>
          </div>
        )}
      </dl>
      <form
        className="admin-group-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const out = await act(
            () =>
              groupDraftsApi.create(draft._id, {
                ...value,
                useLogo: Boolean(p.picture) && useLogo,
              }),
            `${value.name} created`,
          );
          if (out?.logo === 'unavailable')
            toast(
              'The group is made, but Instagram’s picture couldn’t be fetched. Add a logo in Edit.',
            );
          if (out?.group) await askToScan(out.group);
        }}
      >
        <GroupFields value={value} onChange={setValue} />
        {p.picture && (
          // The AI helper's logo suggestion (Phase 39): Instagram's profile picture. Creating the
          // group with this ticked is the admin's confirmation; it is fetched then (the link expires).
          <label className="admin-check admin-logo-suggest">
            <input
              type="checkbox"
              checked={useLogo}
              onChange={(e) => setUseLogo(e.target.checked)}
            />
            <img
              src={p.picture}
              alt=""
              referrerPolicy="no-referrer"
              onError={(e) => (e.currentTarget.hidden = true)}
            />
            <span>
              Use this picture as the group’s logo (shown publicly; remove it any time in Edit)
            </span>
          </label>
        )}
        <div className="admin-actions">
          <button type="submit" disabled={busy}>
            Create group
          </button>
          <button
            type="button"
            className="admin-cancel"
            disabled={busy}
            onClick={() => act(() => groupDraftsApi.update(draft._id, value), 'Draft saved')}
          >
            Save draft
          </button>
          <button
            type="button"
            className="admin-cancel"
            disabled={busy}
            onClick={() => act(() => groupDraftsApi.reject(draft._id), 'Rejected')}
          >
            Reject
          </button>
        </div>
      </form>
    </article>
  );
};

const AdminGroupDrafts = () => {
  const qc = useQueryClient();
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const drafts = useQuery({
    queryKey: ['admin', 'group-drafts'],
    queryFn: () => groupDraftsApi.list(),
  });
  const suggestions = useQuery({
    queryKey: ['admin', 'group-drafts', 'suggestions'],
    queryFn: groupDraftsApi.suggestions,
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'group-drafts'] });
    qc.invalidateQueries({ queryKey: ['admin', 'groups'] });
    qc.invalidateQueries({ queryKey: ['admin', 'instagram'] });
  };
  const draftOne = async (h) => {
    setBusy(true);
    try {
      await groupDraftsApi.draft(h);
      toast.success('Drafted: check it below');
      setHandle('');
      refresh();
    } catch (err) {
      toast.error(errorText(err, 'Couldn’t draft that account'));
    } finally {
      setBusy(false);
    }
  };
  const list = drafts.data || [];
  const ideas = suggestions.data || [];
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">FROM INSTAGRAM</p>
      <h2>Draft a group</h2>
      <p className="admin-note">
        Paste a business or creator account. The AI reads its bio and latest posts and drafts the
        group for you to check.
      </p>
      <form
        className="admin-inline admin-draft-rerun"
        onSubmit={(e) => {
          e.preventDefault();
          if (handle.trim()) draftOne(handle.trim());
        }}
      >
        <label>
          Instagram handle or profile link
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="lodhireads or https://www.instagram.com/lodhireads/"
          />
        </label>
        <div className="admin-actions">
          <button type="submit" disabled={busy || !handle.trim()}>
            {busy ? 'Reading… (10–30 s)' : 'Draft from Instagram'}
          </button>
        </div>
      </form>
      {list.length > 0 && (
        <div className="admin-queue">
          {list.map((d) => (
            <DraftCard key={d._id} draft={d} onDone={refresh} />
          ))}
        </div>
      )}
      {ideas.length > 0 && (
        <>
          <h3 className="admin-subhead">Groups you might add</h3>
          <p className="admin-note">Accounts tagged in posts we read, at least twice.</p>
          <ul className="admin-ai-list">
            {ideas.map((s) => (
              <li key={s.handle} className="admin-ai-row">
                <div className="admin-ai-main">
                  <strong>
                    <a
                      href={`https://www.instagram.com/${s.handle}/`}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      @{s.handle} ↗
                    </a>{' '}
                    · tagged {s.count} times
                  </strong>
                  <span>
                    by{' '}
                    {[...new Set(s.seenIn.map((x) => (x.by ? `@${x.by}` : 'a pasted post')))].join(
                      ', ',
                    )}
                  </span>
                </div>
                <div className="admin-actions">
                  <button type="button" disabled={busy} onClick={() => draftOne(s.handle)}>
                    Draft this group
                  </button>
                  <button
                    type="button"
                    className="admin-cancel"
                    onClick={() =>
                      groupDraftsApi
                        .ignore(s.handle)
                        .then(refresh)
                        .catch((err) => toast.error(errorText(err, 'That didn’t work')))
                    }
                  >
                    Ignore
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};

export default AdminGroupDrafts;
