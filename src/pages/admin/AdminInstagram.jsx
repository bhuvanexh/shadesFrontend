import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { groupsApi } from '../../api/groups';
import { instagramApi, useInstagramStatus } from '../../api/drafts';

// Admin → AI → Instagram (Phase 32): connect the Meta app, then each group with an Instagram
// handle is checked at 09:00, 14:00 and 20:00 IST. The app secret and token never come back.

const errorText = (err, fallback) => err?.response?.data?.message || fallback;
const when = (d) =>
  d
    ? new Date(d).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'never';

const ConnectForm = ({ onDone, canStore }) => {
  const [form, setForm] = useState({ appId: '', appSecret: '', token: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await instagramApi.connect({
        appId: form.appId.trim(),
        appSecret: form.appSecret.trim(),
        token: form.token.trim(),
      });
      toast.success(
        `Connected as @${r.connection.igUsername}${r.scansQueued ? `; scanning ${r.scansQueued} group(s)` : ''}`,
      );
      onDone();
    } catch (err) {
      toast.error(errorText(err, 'Couldn’t connect'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="admin-ai-form" onSubmit={submit} autoComplete="off">
      <p className="admin-note">
        From developers.facebook.com: your app’s <strong>App ID</strong> and{' '}
        <strong>App Secret</strong> (App settings → Basic), and a token from Graph API Explorer with
        your Page and Instagram account ticked. The token is swapped for one that lasts.
      </p>
      <div className="admin-inline">
        <label>
          App ID
          <input required inputMode="numeric" value={form.appId} onChange={set('appId')} />
        </label>
        <label>
          App Secret
          <input
            required
            type="password"
            autoComplete="new-password"
            value={form.appSecret}
            onChange={set('appSecret')}
          />
        </label>
      </div>
      <label>
        Access token
        <input
          required
          type="password"
          autoComplete="new-password"
          value={form.token}
          onChange={set('token')}
          placeholder="EAA…"
        />
      </label>
      <div className="admin-actions">
        <button type="submit" disabled={busy || !canStore}>
          {busy ? 'Connecting…' : 'Connect Instagram'}
        </button>
      </div>
    </form>
  );
};

const GroupRow = ({ g, connected, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const run = async (fn, msg) => {
    setBusy(true);
    try {
      await fn();
      if (msg) toast.success(msg);
      onChanged();
    } catch (err) {
      toast.error(errorText(err, 'That didn’t work'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <li className="admin-ai-row" data-enabled={g.watch.enabled}>
      <div className="admin-ai-main">
        <strong>
          {g.emoji} {g.name} · @{g.handle}
        </strong>
        <span>
          Checked {when(g.watch.lastCheckedAt)}
          {g.watch.lastCheckedAt ? ` · ${g.watch.lastDrafts} new draft(s)` : ''}
          {g.watch.lastAutoRejected
            ? ` · ${g.watch.lastAutoRejected} rejected automatically (past or duplicate)`
            : ''}
          {g.watch.lastCheckedAt ? ` · ${g.watch.lastSkipped || 0} already read, skipped` : ''}
          {g.watch.lastPostAt ? ` · newest post ${when(g.watch.lastPostAt)}` : ''}
          {g.status !== 'active' ? ` · group ${g.status}` : ''}
        </span>
        {g.watch.lastError && <span className="admin-ai-bad">✕ {g.watch.lastError}</span>}
      </div>
      <div className="admin-actions">
        <button
          type="button"
          disabled={busy || !connected || g.status !== 'active'}
          onClick={() =>
            run(() => instagramApi.scan(g._id), 'Scanning: new drafts appear in Drafts shortly')
          }
        >
          Scan now
        </button>
        <button
          type="button"
          className="admin-cancel"
          disabled={busy}
          onClick={() =>
            run(() => groupsApi.update(g._id, { watch: { enabled: !g.watch.enabled } }))
          }
        >
          {g.watch.enabled ? 'Pause' : 'Resume'}
        </button>
      </div>
    </li>
  );
};

const AdminInstagram = () => {
  const qc = useQueryClient();
  const status = useInstagramStatus();
  const [busy, setBusy] = useState(false);
  const [reconnect, setReconnect] = useState(false);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'instagram'] });
    qc.invalidateQueries({ queryKey: ['admin', 'groups'] });
  };
  const s = status.data;
  const c = s?.connection;
  const expiresSoon = c?.expiresAt && new Date(c.expiresAt) - Date.now() < 10 * 864e5;
  const act = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      toast.error(errorText(err, 'That didn’t work'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">INSTAGRAM</p>
      <h2>Groups’ posts</h2>
      <p className="admin-note">
        Business and creator accounts only (not personal or private ones, and not Stories). Checked
        at {s?.schedule?.join(', ') || '09:00, 14:00, 20:00'} IST; a post is never read twice.
      </p>
      {s && !s.watchEnabled && (
        <p className="admin-error">
          Checks are switched off on the server (INSTAGRAM_WATCH_ENABLED).
        </p>
      )}
      {c?.problem && <p className="admin-error">{c.problem}</p>}
      {status.isLoading ? (
        <p>Loading…</p>
      ) : c?.connected && !reconnect ? (
        <>
          <p>
            Connected as <strong>@{c.igUsername}</strong> (Page “{c.pageName}”) ·{' '}
            {c.expiresAt ? `token valid until ${when(c.expiresAt)}` : 'token doesn’t expire'}
          </p>
          {expiresSoon && <p className="admin-error">The token expires soon: connect again.</p>}
          {c.lastError && <p className="admin-error">{c.lastError}</p>}
          <div className="admin-actions">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  const r = await instagramApi.test();
                  (r.ok ? toast.success : toast.error)(r.message);
                })
              }
            >
              Test
            </button>
            <button
              type="button"
              className="admin-cancel"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  await instagramApi.checkAll();
                  toast.success('Checking every group now');
                  setTimeout(refresh, 4000);
                })
              }
            >
              Check all now
            </button>
            <button type="button" className="admin-cancel" onClick={() => setReconnect(true)}>
              Connect again
            </button>
            <button
              type="button"
              className="admin-cancel"
              disabled={busy}
              onClick={() => {
                if (!window.confirm('Disconnect Instagram? Checks stop until you connect again.'))
                  return;
                act(async () => {
                  await instagramApi.disconnect();
                  refresh();
                });
              }}
            >
              Disconnect
            </button>
          </div>
        </>
      ) : (
        <ConnectForm
          canStore={c?.canStore !== false}
          onDone={() => {
            setReconnect(false);
            refresh();
          }}
        />
      )}
      {s?.groups?.length > 0 && (
        <ol className="admin-ai-list">
          {s.groups.map((g) => (
            <GroupRow key={g._id} g={g} connected={Boolean(c?.connected)} onChanged={refresh} />
          ))}
        </ol>
      )}
      {s && !s.groups?.length && (
        <p className="admin-empty">No group has an Instagram handle yet (Admin → Groups).</p>
      )}
    </section>
  );
};

export default AdminInstagram;
