import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { aiApi, useAiProviders } from '../../api/drafts';
import AdminInstagram from './AdminInstagram';

// Admin → AI (Phase 31): the providers that read posts, in the order they're tried. Keys are
// pasted here, stored encrypted on the server and never shown again (only their last 4 characters).

const PROVIDER_INFO = {
  gemini: {
    name: 'Google Gemini',
    keys: 'https://aistudio.google.com/apikey',
    note: 'Free tier. Flash-Lite reads images and is the cheapest.',
  },
  groq: {
    name: 'Groq',
    keys: 'https://console.groq.com/keys',
    note: 'Free tier, very fast. Images need a vision model (e.g. Llama 4 Scout).',
  },
  openrouter: {
    name: 'OpenRouter',
    keys: 'https://openrouter.ai/keys',
    note: 'One key for many models; free models end in “:free” and have low daily limits.',
  },
  openai_compatible: {
    name: 'Other (OpenAI-compatible)',
    keys: '',
    note: 'Any service with an OpenAI-style /chat/completions API. Needs its base URL.',
  },
};

const errorText = (err, fallback) => err?.response?.data?.message || fallback;

const ProviderForm = ({ status, initial = null, onDone }) => {
  const editing = Boolean(initial);
  const [type, setType] = useState(initial?.type || 'gemini');
  const defaults = status?.defaults?.[type] || {};
  const [form, setForm] = useState({
    label: initial?.label || PROVIDER_INFO[type].name,
    apiKey: '',
    baseUrl: initial?.baseUrl || '',
    model: initial?.model || defaults.model || '',
    visionModel: initial?.visionModel || defaults.visionModel || '',
    dailyCap: initial?.dailyCap ?? 0,
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const pickType = (t) => {
    setType(t);
    const d = status?.defaults?.[t] || {};
    setForm((f) => ({
      ...f,
      label: PROVIDER_INFO[t].name,
      model: d.model || '',
      visionModel: d.visionModel || '',
    }));
  };
  const submit = async (e) => {
    e.preventDefault();
    const body = {
      label: form.label.trim(),
      baseUrl: type === 'openai_compatible' ? form.baseUrl.trim() : '',
      model: form.model.trim(),
      visionModel: form.visionModel.trim(),
      dailyCap: Number(form.dailyCap) || 0,
      ...(form.apiKey.trim() ? { apiKey: form.apiKey.trim() } : {}),
    };
    setBusy(true);
    try {
      if (editing) await aiApi.update(initial._id, body);
      else await aiApi.create({ ...body, type });
      toast.success(editing ? 'Saved' : 'Added. Press Test to check the key.');
      onDone();
    } catch (err) {
      toast.error(errorText(err, 'Couldn’t save the provider'));
    } finally {
      setBusy(false);
    }
  };
  const info = PROVIDER_INFO[type];
  return (
    <form className="admin-ai-form" onSubmit={submit} autoComplete="off">
      {!editing && (
        <label>
          Provider
          <select value={type} onChange={(e) => pickType(e.target.value)}>
            {Object.entries(PROVIDER_INFO).map(([t, i]) => (
              <option key={t} value={t}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="admin-note">
        {info.note}{' '}
        {info.keys && (
          <a href={info.keys} target="_blank" rel="noreferrer noopener">
            Get a key ↗
          </a>
        )}
      </p>
      <div className="admin-inline">
        <label>
          Name
          <input required minLength={2} maxLength={40} value={form.label} onChange={set('label')} />
        </label>
        <label>
          API key {editing ? '(leave empty to keep the current one)' : ''}
          <input
            type="password"
            autoComplete="new-password"
            required={!editing}
            minLength={8}
            maxLength={400}
            value={form.apiKey}
            onChange={set('apiKey')}
            placeholder={editing ? initial.apiKey : 'Paste the key'}
          />
        </label>
      </div>
      {type === 'openai_compatible' && (
        <label>
          Base URL
          <input
            type="url"
            required
            value={form.baseUrl}
            onChange={set('baseUrl')}
            placeholder="https://api.example.com/v1"
          />
        </label>
      )}
      <div className="admin-inline">
        <label>
          Model (text posts)
          <input
            required
            maxLength={120}
            value={form.model}
            onChange={set('model')}
            list={initial?._id ? `models-${initial._id}` : undefined}
          />
        </label>
        <label>
          Vision model (posts with images; empty = same)
          <input
            maxLength={120}
            value={form.visionModel}
            onChange={set('visionModel')}
            list={initial?._id ? `models-${initial._id}` : undefined}
          />
        </label>
      </div>
      <label>
        Daily cap (calls a day; 0 = only the provider’s own limit)
        <input type="number" min="0" max="100000" value={form.dailyCap} onChange={set('dailyCap')} />
      </label>
      <div className="admin-actions">
        <button type="submit" disabled={busy || (!editing && !status?.canStoreKeys)}>
          {busy ? 'Saving…' : editing ? 'Save' : 'Add provider'}
        </button>
        <button type="button" className="admin-cancel" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
};

const ProviderRow = ({ p, index, count, status, onMove, onChanged }) => {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [models, setModels] = useState([]);
  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      toast.error(errorText(err, 'That didn’t work'));
    } finally {
      setBusy(false);
    }
  };
  const test = () =>
    run(async () => {
      const r = await aiApi.test(p._id);
      setModels(r.models || []);
      (r.ok ? toast.success : toast.error)(r.message);
      onChanged();
    });
  return (
    <li className="admin-ai-row" data-enabled={p.enabled}>
      <div className="admin-ai-main">
        <strong>
          {index + 1}. {p.label}
        </strong>
        <span>
          {PROVIDER_INFO[p.type]?.name || p.type} · key {p.apiKey} · {p.model}
          {p.visionModel ? ` · images: ${p.visionModel}` : ''}
          {p.dailyCap ? ` · cap ${p.dailyCap}/day` : ''}
        </span>
        {p.lastTest?.at && (
          <span className={p.lastTest.ok ? 'admin-ai-ok' : 'admin-ai-bad'}>
            {p.lastTest.ok ? '✓' : '✕'} {p.lastTest.message}
          </span>
        )}
      </div>
      <div className="admin-actions">
        <button type="button" className="admin-cancel" disabled={busy || index === 0} onClick={() => onMove(-1)} aria-label={`Move ${p.label} up`}>
          ↑
        </button>
        <button type="button" className="admin-cancel" disabled={busy || index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${p.label} down`}>
          ↓
        </button>
        <button type="button" disabled={busy} onClick={test}>
          {busy ? 'Testing…' : 'Test'}
        </button>
        <button
          type="button"
          className="admin-cancel"
          disabled={busy}
          onClick={() => run(async () => {
            await aiApi.update(p._id, { enabled: !p.enabled });
            onChanged();
          })}
        >
          {p.enabled ? 'Turn off' : 'Turn on'}
        </button>
        <button type="button" className="admin-cancel" onClick={() => setEditing((e) => !e)}>
          Edit
        </button>
        <button
          type="button"
          className="admin-cancel"
          disabled={busy}
          onClick={() => {
            if (!window.confirm(`Delete ${p.label} and its key?`)) return;
            run(async () => {
              await aiApi.remove(p._id);
              onChanged();
            });
          }}
        >
          Delete
        </button>
      </div>
      {models.length > 0 && (
        <datalist id={`models-${p._id}`}>
          {models.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      )}
      {models.length > 0 && !editing && (
        <p className="admin-note">{models.length} models available: Edit to pick one.</p>
      )}
      {editing && (
        <ProviderForm
          status={status}
          initial={p}
          onDone={() => {
            setEditing(false);
            onChanged();
          }}
        />
      )}
    </li>
  );
};

const Usage = () => {
  const usage = useQuery({ queryKey: ['admin', 'ai', 'usage'], queryFn: () => aiApi.usage(7) });
  const rows = usage.data || [];
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">USAGE · LAST 7 DAYS (IST)</p>
      {rows.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Provider</th>
                <th>Calls</th>
                <th>Failed</th>
                <th>Tokens in</th>
                <th>Tokens out</th>
                <th>Images</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.day}-${r.provider}`}>
                  <td>{r.day}</td>
                  <td>{r.label}</td>
                  <td>{r.calls}</td>
                  <td>{r.failures}</td>
                  <td>{r.promptTokens.toLocaleString('en-IN')}</td>
                  <td>{r.outputTokens.toLocaleString('en-IN')}</td>
                  <td>{r.images}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="admin-empty">No AI calls yet.</p>
      )}
    </section>
  );
};

const AdminAi = () => {
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ['admin', 'ai', 'status'], queryFn: aiApi.status });
  const providers = useAiProviders();
  const [adding, setAdding] = useState(false);
  const list = providers.data || [];
  const s = status.data;
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'ai'] });
  const move = async (i, dir) => {
    const ids = list.map((p) => p._id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    try {
      await aiApi.order(ids);
      refresh();
    } catch (err) {
      toast.error(errorText(err, 'Couldn’t reorder'));
    }
  };
  return (
    <>
      <section className="admin-card admin-wide">
        <p className="admin-kicker">AI PROVIDERS</p>
        <h2>Who reads the posts</h2>
        <p className="admin-note">
          Tried top to bottom: when one fails or hits its limit, the next one reads the post.
          {s?.envGemini ? ` After these, the Gemini key in the server’s .env (${s.envGeminiModel}).` : ''}{' '}
          Free tiers may use what they read to train their models.
        </p>
        {s && !s.enabled && (
          <p className="admin-error">AI drafts are switched off on the server (AI_DRAFTS_ENABLED).</p>
        )}
        {s?.mock && <p className="admin-error">Development mock: no real AI is called.</p>}
        {s && !s.canStoreKeys && <p className="admin-error">{s.secretsKeyProblem}</p>}
        {providers.isLoading ? (
          <p>Loading…</p>
        ) : list.length ? (
          <ol className="admin-ai-list">
            {list.map((p, i) => (
              <ProviderRow
                key={p._id}
                p={p}
                index={i}
                count={list.length}
                status={s}
                onMove={(dir) => move(i, dir)}
                onChanged={refresh}
              />
            ))}
          </ol>
        ) : (
          <p className="admin-empty">
            No providers added{s?.envGemini ? ': the server’s Gemini key is used.' : '. Add one to read posts.'}
          </p>
        )}
        {adding ? (
          <ProviderForm
            status={s}
            onDone={() => {
              setAdding(false);
              refresh();
            }}
          />
        ) : (
          <div className="admin-actions">
            <button type="button" onClick={() => setAdding(true)} disabled={!s?.canStoreKeys}>
              + Add a provider
            </button>
          </div>
        )}
      </section>
      <AdminInstagram />
      <Usage />
    </>
  );
};

export default AdminAi;
