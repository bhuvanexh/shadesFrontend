import { useState } from 'react';
import toast from 'react-hot-toast';
import { RotateCcw, Search } from 'lucide-react';
import { rewindApi, useRewindAdminMutation } from '../../api/rewind';
import { lookFor } from '../rewind/rewindLogic';
import Visual from '../rewind/visuals/Visual';
import { TEMPLATE_FIELDS, TEMPLATE_LABEL, paramsFor, visualBody } from './rewindVisualForm';

// Admin → Rewind → a card's visual (Phase 44): which animated template, its words, and the picture
// (a free-licensed Commons photo or a GIPHY GIF, checked by the server) plus an official YouTube
// link. A small live preview replays the scene. Losses and tragedies are always "remember".

const QUIET = ['loss', 'tragedy'];

const errorText = (err) => err?.response?.data?.message || 'That didn’t work';

const Field = ({ field, value, onChange }) => {
  if (field.type === 'select')
    return (
      <label>
        {field.label}
        <select value={value ?? field.options[0]} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
    );
  return (
    <label>
      {field.label}
      <input
        value={value ?? ''}
        inputMode={field.type === 'number' ? 'decimal' : undefined}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
};

const MediaSearch = ({ provider, initial, onPick }) => {
  const [q, setQ] = useState(initial || '');
  const [state, setState] = useState({ busy: false, data: null, error: '' });
  const search = async (e) => {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setState({ busy: true, data: null, error: '' });
    try {
      setState({ busy: false, data: await rewindApi.searchMedia(provider, q.trim()), error: '' });
    } catch (err) {
      setState({ busy: false, data: null, error: errorText(err) });
    }
  };
  const { data } = state;
  return (
    <div className="admin-rv-search">
      <form onSubmit={search} className="admin-rv-searchbar">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={provider === 'giphy' ? 'Search GIPHY' : 'Search Wikimedia Commons'}
          aria-label={provider === 'giphy' ? 'Search GIPHY' : 'Search Wikimedia Commons'}
        />
        <button type="submit" className="btn-secondary" disabled={state.busy}>
          <Search size={14} aria-hidden="true" /> {state.busy ? 'Searching…' : 'Search'}
        </button>
      </form>
      {state.error && <p className="admin-rw-over">{state.error}</p>}
      {data && !data.configured && (
        <p className="admin-note">
          GIF search is off: add a GIPHY key (GIPHY_API_KEY) on the server to turn it on.
        </p>
      )}
      {data?.configured && !data.results.length && <p className="admin-note">Nothing found.</p>}
      {data?.results?.length > 0 && (
        <div className="admin-rv-results">
          {data.results.map((r) => (
            <button
              key={r.pageUrl}
              type="button"
              className="admin-rv-result"
              onClick={() => onPick(r)}
              title={`${r.title} · ${r.author} · ${r.licence}`}
            >
              <img src={r.url} alt={r.title} loading="lazy" referrerPolicy="no-referrer" />
              <small>{provider === 'giphy' ? r.author || 'GIPHY' : r.licence}</small>
            </button>
          ))}
        </div>
      )}
      {provider === 'giphy' && <p className="admin-note">Powered by GIPHY · G and PG only.</p>}
    </div>
  );
};

const VisualEditor = ({ card }) => {
  const quiet = QUIET.includes(card.type);
  const start = card.visual || { template: quiet ? 'remember' : 'poster', params: {}, image: null };
  const [template, setTemplate] = useState(start.template);
  const [params, setParams] = useState(() => paramsFor(start.template, start.params));
  const [image, setImage] = useState(start.image);
  const [youtube, setYoutube] = useState(
    card.visual?.youtubeId ? `https://www.youtube.com/watch?v=${card.visual.youtubeId}` : '',
  );
  const [picker, setPicker] = useState(null);
  const [replay, setReplay] = useState(0);
  const save = useRewindAdminMutation(({ id, body }) => rewindApi.updateVisual(id, body));
  const [bg, accent] = lookFor(card.type);
  const hint = card.visualHint || {};

  const chooseTemplate = (t) => {
    setTemplate(t);
    setParams(paramsFor(t, params));
  };
  const submit = async () => {
    try {
      const res = await save.mutateAsync({
        id: card._id,
        body: visualBody({ template, params, image, youtube, quiet }),
      });
      toast.success('Visual saved');
      for (const w of res?.warnings || []) toast(w);
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const draft = {
    ...card,
    visual: { template, params: visualBody({ template, params }).params, image, youtubeId: null },
  };

  return (
    <div className="admin-rv">
      <div
        className="admin-rv-preview rw-card"
        style={{ background: bg, '--rw-accent': accent, '--rw-bg': bg }}
        key={replay}
      >
        <Visual card={draft} />
        <button
          type="button"
          className="admin-rv-replay"
          onClick={() => setReplay((n) => n + 1)}
          aria-label="Replay the animation"
          title="Replay"
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="admin-rv-fields">
        {quiet ? (
          <p className="admin-note">
            Losses and tragedies always use the quiet “remember” scene: no picture, no GIF, no
            video.
          </p>
        ) : (
          <label>
            Template
            <select value={template} onChange={(e) => chooseTemplate(e.target.value)}>
              {Object.entries(TEMPLATE_LABEL)
                .filter(([id]) => id !== 'remember')
                .map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
        )}
        <div className="admin-rw-grid">
          {(TEMPLATE_FIELDS[template] || []).map((f) => (
            <Field
              key={f.key}
              field={f}
              value={params[f.key]}
              onChange={(v) => setParams({ ...params, [f.key]: v })}
            />
          ))}
        </div>
        {!quiet && (
          <>
            <div className="admin-rv-image">
              <strong>Picture</strong>
              {image ? (
                <p className="admin-note">
                  {image.source === 'giphy' ? 'GIF from GIPHY' : 'Commons'} · {image.author}{' '}
                  {image.licence && `· ${image.licence}`}{' '}
                  <a href={image.pageUrl} target="_blank" rel="noopener noreferrer">
                    source
                  </a>{' '}
                  <button type="button" className="admin-link" onClick={() => setImage(null)}>
                    Remove
                  </button>
                </p>
              ) : (
                <p className="admin-note">
                  None.{' '}
                  {card.item?.catalog?.thumbUrl &&
                    'The catalogue cover is used where the scene has a picture.'}
                </p>
              )}
              <div className="admin-subtabs" role="group" aria-label="Find a picture">
                {[
                  ['commons', 'Commons photo'],
                  ['giphy', 'GIF'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className="admin-pill"
                    aria-pressed={picker === id}
                    onClick={() => setPicker(picker === id ? null : id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {picker && (
                <MediaSearch
                  key={picker}
                  provider={picker}
                  initial={picker === 'giphy' ? hint.giphyQuery : card.title}
                  onPick={(r) => {
                    setImage(r);
                    setPicker(null);
                  }}
                />
              )}
            </div>
            <label>
              YouTube (official uploads only)
              <input
                value={youtube}
                placeholder="https://www.youtube.com/watch?v=…"
                onChange={(e) => setYoutube(e.target.value)}
              />
            </label>
          </>
        )}
        {hint.note && <p className="admin-note">Drafter’s note: {hint.note}</p>}
        <div className="admin-actions">
          <button type="button" className="btn-primary" disabled={save.isPending} onClick={submit}>
            {save.isPending ? 'Checking…' : 'Save visual'}
          </button>
          {card.visualEdited && <span className="admin-note">edited here; imports keep it</span>}
        </div>
      </div>
    </div>
  );
};

export default VisualEditor;
