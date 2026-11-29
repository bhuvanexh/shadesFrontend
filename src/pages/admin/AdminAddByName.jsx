import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Check, LoaderCircle, RotateCcw } from 'lucide-react';
import { adminApi, errorText } from '../../api/admin';
import Cover from '../../components/shades/Cover';
import {
  KIND_OPTIONS,
  MAX_NAMES,
  PROVIDER_LABEL,
  TIER_OPTIONS,
  defaultChoice,
  outcomeText,
  parseNames,
  pendingCount,
  resultKey,
  summarize,
} from './addByNameLogic';

// Add by name (Phase 12d): type or paste names, pick the right match for each, add them. What
// belongs to an item comes with it (an artist's songs and albums, an album's songs, a film's
// director, a book's author), and everything added is lifted slightly in search. Every step is
// checked and audit-logged on the server; this screen only calls it.

const SHADE_OF_KIND = {
  artist: 'music',
  album: 'music',
  song: 'music',
  film: 'film',
  director: 'film',
  book: 'books',
  author: 'books',
};

const fresh = (name) => ({
  name,
  status: 'searching',
  results: [],
  unavailable: [],
  choice: null,
  outcome: null,
  adding: false,
  error: null,
});

const Result = ({ r }) => (
  <span className="admin-add-result">
    <span className={`shade-accent--${SHADE_OF_KIND[r.kind]}`}>
      <Cover url={r.thumbUrl} kind={r.kind} size={36} />
    </span>
    <span className="admin-add-result-text">
      <strong>{r.title}</strong>
      {r.subtitle ? <span>{r.subtitle}</span> : null}
      <small>
        {PROVIDER_LABEL[r.provider] || r.provider}
        {r.existing
          ? ` · already in the catalogue${
              r.existing.userCount ? `, ${r.existing.userCount} on Shades` : ''
            }`
          : ''}
      </small>
    </span>
  </span>
);

const AdminAddByName = () => {
  const qc = useQueryClient();
  const [kind, setKind] = useState('song');
  const [tier, setTier] = useState('standard');
  const [text, setText] = useState('');
  const [rows, setRows] = useState(null); // null while typing; one row per name once searched
  const [busy, setBusy] = useState(null); // 'searching' | 'adding' | null
  const [dropped, setDropped] = useState(0);
  const run = useRef(0);
  const latest = useRef(null);
  latest.current = rows;

  const patch = (i, change) =>
    setRows((cur) => cur && cur.map((row, j) => (j === i ? { ...row, ...change } : row)));

  const searchRow = async (i, name, token) => {
    try {
      const data = await adminApi.catalogLookup({ kind, q: name });
      if (run.current !== token) return;
      patch(i, {
        status: 'ready',
        results: data.results,
        unavailable: data.unavailable || [],
        choice: defaultChoice(data.results),
        error: null,
      });
    } catch (err) {
      if (run.current === token) patch(i, { status: 'error', error: errorText(err) });
    }
  };

  const search = async (e) => {
    e.preventDefault();
    const { names, dropped: extra } = parseNames(text);
    if (!names.length) return;
    const token = ++run.current;
    setDropped(extra);
    setRows(names.map(fresh));
    setBusy('searching');
    // One at a time: Apple allows about 20 calls a minute from one address.
    for (let i = 0; i < names.length; i += 1) {
      if (run.current !== token) return;
      // eslint-disable-next-line no-await-in-loop -- sequential on purpose
      await searchRow(i, names[i], token);
    }
    if (run.current === token) setBusy(null);
  };

  const retry = async (i) => {
    patch(i, { status: 'searching', error: null });
    await searchRow(i, latest.current[i].name, run.current);
  };

  const addAll = async () => {
    const token = ++run.current;
    setBusy('adding');
    const total = latest.current.length;
    // Counted here, not read back from state (a state update has not landed by the last line).
    const done = { added: 0, existing: 0, failed: 0 };
    for (let i = 0; i < total; i += 1) {
      if (run.current !== token) return;
      const row = latest.current[i];
      if (row.choice == null || (row.outcome && !row.outcome.error)) continue;
      const chosen = row.results.find((r) => resultKey(r) === row.choice);
      if (!chosen) continue;
      patch(i, { adding: true, outcome: null });
      try {
        // eslint-disable-next-line no-await-in-loop -- sequential on purpose
        const out = await adminApi.catalogAddByName({
          kind: chosen.kind,
          provider: chosen.provider,
          providerId: chosen.providerId,
          ...(chosen.kind === 'artist' && { tier }),
        });
        patch(i, { adding: false, outcome: out });
        done[out.created ? 'added' : 'existing'] += 1;
      } catch (err) {
        patch(i, { adding: false, outcome: { error: errorText(err) } });
        done.failed += 1;
      }
    }
    if (run.current !== token) return;
    setBusy(null);
    qc.invalidateQueries({ queryKey: ['admin', 'catalog'] });
    if (done.failed) toast.error(`${done.failed} couldn’t be added. Try those again.`);
    else
      toast.success(`Added ${done.added}${done.existing ? `, ${done.existing} already in` : ''}`);
  };

  const startOver = () => {
    run.current += 1;
    setRows(null);
    setBusy(null);
    setText('');
  };

  const left = rows ? pendingCount(rows) : 0;
  const tally = rows ? summarize(rows) : null;
  const done = rows && !busy && left === 0 && tally.added + tally.existing > 0;

  return (
    <section aria-labelledby="cat-add-name">
      <h3 className="admin-cat-h" id="cat-add-name">
        Add by name
      </h3>
      <p className="admin-note">
        Type or paste names, one per line. You choose the right match for each; an artist comes with
        their songs and albums, an album with its songs, a film with its director, a book with its
        author. Everything you add ranks slightly higher in search.
      </p>

      {!rows ? (
        <form onSubmit={search} className="admin-add-form">
          <div className="admin-add-controls">
            <label>
              What are you adding?
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                {KIND_OPTIONS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            {kind === 'artist' && (
              <label>
                How much of their catalogue
                <select value={tier} onChange={(e) => setTier(e.target.value)}>
                  {TIER_OPTIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <label>
            Names (up to {MAX_NAMES})
            <textarea
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'God’s Plan\nTum Hi Ho\n…'}
            />
          </label>
          <div>
            <button type="submit" disabled={!parseNames(text).names.length}>
              Search
            </button>
          </div>
        </form>
      ) : (
        <div className="admin-add-review">
          <p className="admin-note">
            {KIND_OPTIONS.find(([v]) => v === kind)?.[1]}s
            {kind === 'artist' ? ` · ${TIER_OPTIONS.find(([v]) => v === tier)?.[1]}` : ''}
            {dropped ? ` · ${dropped} past ${MAX_NAMES} left out` : ''}
          </p>
          <ol className="admin-add-rows">
            {rows.map((row, i) => (
              <li key={`${i}:${row.name}`}>
                <fieldset className="admin-add-row" disabled={busy === 'adding' || row.adding}>
                  <legend>{row.name}</legend>
                  {row.status === 'searching' && (
                    <p className="admin-note admin-add-wait">
                      <LoaderCircle className="w-4 h-4 admin-add-spin" aria-hidden="true" />{' '}
                      Searching…
                    </p>
                  )}
                  {row.status === 'error' && (
                    <p className="admin-add-problem">
                      {row.error}{' '}
                      <button
                        type="button"
                        className="admin-add-quiet"
                        onClick={() => retry(i)}
                        disabled={busy === 'adding'}
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" /> Try again
                      </button>
                    </p>
                  )}
                  {row.status === 'ready' && (
                    <>
                      {row.unavailable.length > 0 && (
                        <p className="admin-note">
                          {row.unavailable
                            .map((p) => PROVIDER_LABEL[p === 'apple' ? 'itunes' : p] || p)
                            .join(', ')}{' '}
                          didn’t answer, so this list may be short.
                        </p>
                      )}
                      {row.results.length === 0 && <p className="admin-note">Nothing found.</p>}
                      {row.results.map((r) => (
                        <label key={resultKey(r)} className="admin-add-option">
                          <input
                            type="radio"
                            name={`pick-${i}`}
                            checked={row.choice === resultKey(r)}
                            onChange={() => patch(i, { choice: resultKey(r), outcome: null })}
                          />
                          <Result r={r} />
                        </label>
                      ))}
                      <label className="admin-add-option admin-add-skip">
                        <input
                          type="radio"
                          name={`pick-${i}`}
                          checked={row.choice == null}
                          onChange={() => patch(i, { choice: null, outcome: null })}
                        />
                        <span>Skip this one</span>
                      </label>
                    </>
                  )}
                  {row.adding && (
                    <p className="admin-note admin-add-wait">
                      <LoaderCircle className="w-4 h-4 admin-add-spin" aria-hidden="true" /> Adding…
                      an artist’s catalogue can take a few seconds.
                    </p>
                  )}
                  {row.outcome && !row.adding && (
                    <p
                      className={row.outcome.error ? 'admin-add-problem' : 'admin-add-outcome'}
                      role="status"
                    >
                      {row.outcome.error ? (
                        row.outcome.error
                      ) : (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />{' '}
                          {outcomeText(row.outcome)}
                        </>
                      )}
                    </p>
                  )}
                </fieldset>
              </li>
            ))}
          </ol>
          <div className="admin-add-actions">
            {!done && (
              <button type="button" onClick={addAll} disabled={busy !== null || left === 0}>
                {busy === 'adding'
                  ? 'Adding…'
                  : busy === 'searching'
                    ? 'Searching…'
                    : `Add ${left} selected`}
              </button>
            )}
            <button
              type="button"
              className="admin-add-quiet"
              onClick={startOver}
              disabled={busy === 'adding'}
            >
              {done ? 'Add more' : 'Start over'}
            </button>
            {tally && (tally.added > 0 || tally.existing > 0 || tally.failed > 0) && (
              <span className="admin-note" role="status">
                {tally.added} added
                {tally.existing ? ` · ${tally.existing} already in` : ''}
                {tally.failed ? ` · ${tally.failed} failed` : ''}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default AdminAddByName;
