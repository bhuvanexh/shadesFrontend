import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp } from 'lucide-react';
import {
  rewindApi,
  useRewindAdminCards,
  useRewindAdminMutation,
  useRewindAdminPrices,
  useRewindAdminSummary,
} from '../../api/rewind';
import { TYPE_LABEL, lookFor, rupees } from '../rewind/rewindLogic';
import VisualEditor from './AdminRewindVisual';
import { TEMPLATE_LABEL } from './rewindVisualForm';

// Admin → Rewind (Phase 40, spec §11.5): review the imported cards and prices. Nothing is public
// until it is approved here. Editing a card marks it edited, so a re-import never overwrites it.

const TYPES = Object.keys(TYPE_LABEL);
const TONES = ['positive', 'negative', 'neutral'];
const SCOPES = ['india', 'delhi', 'world'];
const ITEM_KINDS = ['film', 'song', 'album', 'book', 'artist'];
const STATUS_FILTERS = [
  ['', 'All'],
  ['draft', 'Drafts'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
];
const LIMITS = { title: 60, line: 140, detail: 280 };
const SERIES_LABEL = {
  petrol_delhi: 'Petrol, Delhi',
  momos_plate: 'Street momos, plate',
  maggi_pack: 'Maggi Masala pack',
  usd_inr: 'US dollar',
  gold_10g: 'Gold, 10 g',
};

const errorText = (err) =>
  err?.response?.data?.errors?.join(' ') || err?.response?.data?.message || 'That didn’t work';

/** What a phone shows for this card (a quick look, not the full animation). */
const Preview = ({ card }) => {
  const [bg, accent] = lookFor(card.type);
  return (
    <div className="admin-rw-preview" style={{ background: bg, '--rw-accent': accent }}>
      <span className="admin-rw-kicker">
        {card.year} · {TYPE_LABEL[card.type]}
      </span>
      {card.item?.catalog?.thumbUrl && (
        <img
          src={card.item.catalog.thumbUrl}
          alt=""
          width={64}
          height={64}
          referrerPolicy="no-referrer"
        />
      )}
      <strong>{card.title}</strong>
      <span>{card.line}</span>
    </div>
  );
};

const Counter = ({ value, max }) => (
  <small className={value.length > max ? 'admin-rw-over' : 'admin-note'}>
    {value.length}/{max}
  </small>
);

const CardRow = ({ card, first, last, onMove }) => {
  const [draft, setDraft] = useState(null);
  const d = draft || card;
  const save = useRewindAdminMutation(({ id, body }) => rewindApi.updateCard(id, body));
  const status = useRewindAdminMutation(({ id, s }) => rewindApi.setCardStatus(id, s));
  const set = (key, value) => setDraft({ ...d, [key]: value });
  const setItem = (key, value) =>
    setDraft({ ...d, item: { ...(d.item || { kind: 'film', title: '' }), [key]: value } });

  const changed = useMemo(() => {
    if (!draft) return null;
    const body = {};
    for (const k of ['type', 'tone', 'scope', 'title', 'line', 'detail', 'date'])
      if ((draft[k] ?? '') !== (card[k] ?? ''))
        body[k] = draft[k] === '' && k === 'date' ? null : draft[k];
    const itemKey = (i) => (i ? [i.kind, i.title, i.creator, i.film, i.year].join('|') : '');
    if (itemKey(draft.item) !== itemKey(card.item)) {
      const i = draft.item;
      body.item = i?.title
        ? {
            kind: i.kind,
            title: i.title,
            creator: i.creator || '',
            ...(i.film ? { film: i.film } : {}),
            year: i.year ? Number(i.year) : null,
          }
        : null;
    }
    return Object.keys(body).length ? body : null;
  }, [draft, card]);

  const run = async (fn, msg) => {
    try {
      await fn();
      setDraft(null);
      toast.success(msg);
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  return (
    <article className="admin-rw-card" data-status={card.status}>
      <Preview card={d} />
      <div className="admin-rw-fields">
        <div className="admin-rw-meta">
          <em className={`admin-status admin-status--${card.status}`}>{card.status}</em>
          <span className={`admin-rw-conf is-${card.confidence}`}>
            {card.confidence} confidence
          </span>
          {card.edited && <span className="admin-note">edited</span>}
          {card.isDemo && <span className="admin-note">sample (development only)</span>}
          <span className="admin-note">{card.id}</span>
        </div>
        {card.reviewerNote && <p className="admin-rw-reviewer">Note: {card.reviewerNote}</p>}
        <div className="admin-rw-grid">
          <label>
            Type
            <select value={d.type} onChange={(e) => set('type', e.target.value)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tone
            <select value={d.tone} onChange={(e) => set('tone', e.target.value)}>
              {TONES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Scope
            <select value={d.scope} onChange={(e) => set('scope', e.target.value)}>
              {SCOPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input
              value={d.date || ''}
              placeholder="YYYY-MM-DD"
              onChange={(e) => set('date', e.target.value)}
            />
          </label>
        </div>
        <label>
          Title <Counter value={d.title} max={LIMITS.title} />
          <input value={d.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label>
          Line <Counter value={d.line} max={LIMITS.line} />
          <textarea rows={2} value={d.line} onChange={(e) => set('line', e.target.value)} />
        </label>
        <label>
          Detail <Counter value={d.detail || ''} max={LIMITS.detail} />
          <textarea
            rows={2}
            value={d.detail || ''}
            onChange={(e) => set('detail', e.target.value)}
          />
        </label>
        <details>
          <summary>
            Item {d.item ? `· ${d.item.title}` : '· none'} ·{' '}
            {card.match === 'matched' || card.match === 'manual'
              ? 'linked to the catalogue (Add to my shade works)'
              : card.match === 'unmatched'
                ? 'not found in the catalogue'
                : 'no item'}
          </summary>
          <div className="admin-rw-grid">
            <label>
              Kind
              <select
                value={d.item?.kind || 'film'}
                onChange={(e) => setItem('kind', e.target.value)}
              >
                {ITEM_KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input
                value={d.item?.title || ''}
                onChange={(e) => setItem('title', e.target.value)}
              />
            </label>
            <label>
              Creator
              <input
                value={d.item?.creator || ''}
                onChange={(e) => setItem('creator', e.target.value)}
              />
            </label>
            <label>
              Year
              <input
                inputMode="numeric"
                value={d.item?.year || ''}
                onChange={(e) => setItem('year', e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
            </label>
          </div>
          <p className="admin-note">
            Changing the item looks it up in the catalogue again. Clear its title to remove it.
          </p>
        </details>
        {/* Phase 44: the animated scene and its picture (saved on its own). */}
        <details className="admin-rv-wrap">
          <summary>
            Visual ·{' '}
            {card.visual
              ? `${TEMPLATE_LABEL[card.visual.template] || card.visual.template}${card.visual.image ? ' + picture' : ''}`
              : 'none yet (the cover floats)'}
          </summary>
          <VisualEditor key={card._id + (card.visual?.template || '')} card={card} />
        </details>
        <p className="admin-rw-sources">
          Sources:{' '}
          {card.sources.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title || s.url}
            </a>
          ))}
        </p>
        <div className="admin-actions">
          <button
            type="button"
            className="btn-primary"
            disabled={!changed || save.isPending}
            onClick={() => run(() => save.mutateAsync({ id: card._id, body: changed }), 'Saved')}
          >
            Save changes
          </button>
          {draft && (
            <button type="button" className="btn-secondary" onClick={() => setDraft(null)}>
              Undo
            </button>
          )}
          {card.status !== 'approved' && (
            <button
              type="button"
              className="btn-secondary"
              disabled={Boolean(changed)}
              title={changed ? 'Save your changes first' : undefined}
              onClick={() =>
                run(() => status.mutateAsync({ id: card._id, s: 'approved' }), 'Approved')
              }
            >
              Approve
            </button>
          )}
          {card.status !== 'rejected' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                run(() => status.mutateAsync({ id: card._id, s: 'rejected' }), 'Rejected')
              }
            >
              Reject
            </button>
          )}
          {card.status !== 'draft' && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                run(() => status.mutateAsync({ id: card._id, s: 'draft' }), 'Back to draft')
              }
            >
              Back to draft
            </button>
          )}
          <span className="admin-rw-move">
            <button
              type="button"
              className="btn-secondary"
              aria-label="Move up"
              disabled={first}
              onClick={() => onMove(-1)}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              className="btn-secondary"
              aria-label="Move down"
              disabled={last}
              onClick={() => onMove(1)}
            >
              <ArrowDown size={14} />
            </button>
          </span>
        </div>
      </div>
    </article>
  );
};

const Cards = ({ summary }) => {
  const first = summary?.first ?? 1995;
  const lastYear = summary?.last ?? 2026;
  const withCards = Object.keys(summary?.years || {}).map(Number);
  const [year, setYear] = useState(() => withCards[0] || lastYear);
  const [statusFilter, setStatusFilter] = useState('');
  const { data: cards = [], isPending } = useRewindAdminCards({
    year,
    ...(statusFilter && { status: statusFilter }),
  });
  const bulk = useRewindAdminMutation(() => rewindApi.approveHigh(year));
  const reorder = useRewindAdminMutation((ids) => rewindApi.reorder(year, ids));
  const years = [];
  for (let y = first; y <= lastYear; y += 1) years.push(y);
  const counts = (y) => summary?.years?.[y] || { draft: 0, approved: 0, rejected: 0 };
  const highDrafts = cards.filter((c) => c.status === 'draft' && c.confidence === 'high').length;

  const move = async (index, dir) => {
    // Reordering needs every card of the year in view.
    if (statusFilter) {
      toast('Show all cards to reorder');
      return;
    }
    const ids = cards.map((c) => c._id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + dir, 0, moved);
    try {
      await reorder.mutateAsync(ids);
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  return (
    <>
      <div className="admin-filters admin-rw-filters">
        <label>
          Year
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => {
              const c = counts(y);
              const total = c.draft + c.approved + c.rejected;
              return (
                <option key={y} value={y}>
                  {y}
                  {total ? ` · ${c.draft} to review · ${c.approved} approved` : ' · nothing yet'}
                </option>
              );
            })}
          </select>
        </label>
        <div className="admin-subtabs" role="group" aria-label="Status">
          {STATUS_FILTERS.map(([id, label]) => (
            <button
              key={id || 'all'}
              type="button"
              className="admin-pill"
              aria-pressed={statusFilter === id}
              onClick={() => setStatusFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="admin-actions">
        <button
          type="button"
          className="btn-secondary"
          disabled={!highDrafts || bulk.isPending}
          onClick={async () => {
            try {
              const r = await bulk.mutateAsync();
              toast.success(`${r.approved} approved`);
            } catch (err) {
              toast.error(errorText(err));
            }
          }}
        >
          Approve all high-confidence drafts in {year} ({highDrafts})
        </button>
      </div>
      {isPending ? (
        <div className="admin-skeleton" />
      ) : !cards.length ? (
        <p className="admin-empty">
          No cards for {year}
          {statusFilter ? ` with status “${statusFilter}”` : ''}. Import files with{' '}
          <code>npm run rewind:import -- --apply</code> in the backend.
        </p>
      ) : (
        <div className="admin-rw-list">
          {cards.map((card, i) => (
            <CardRow
              key={card._id}
              card={card}
              first={i === 0}
              last={i === cards.length - 1}
              onMove={(dir) => move(i, dir)}
            />
          ))}
        </div>
      )}
    </>
  );
};

const PriceRow = ({ p }) => {
  const [value, setValue] = useState(String(p.value));
  const save = useRewindAdminMutation((body) => rewindApi.updatePrice(p._id, body));
  const status = useRewindAdminMutation((s) => rewindApi.setPriceStatus(p._id, s));
  const act = async (fn, msg) => {
    try {
      await fn();
      toast.success(msg);
    } catch (err) {
      toast.error(errorText(err));
    }
  };
  const dirty = Number(value) !== p.value;
  return (
    <tr data-status={p.status}>
      <td>{p.year}</td>
      <td>
        <input
          className="admin-rw-price-input"
          inputMode="decimal"
          value={value}
          aria-label={`${SERIES_LABEL[p.series]} ${p.year}`}
          onChange={(e) => setValue(e.target.value)}
        />
        <small className="admin-note"> {rupees(p.value, p.series === 'gold_10g' ? 0 : 2)}</small>
      </td>
      <td>{p.asOf || '—'}</td>
      <td>
        <span className={`admin-rw-conf is-${p.confidence}`}>{p.confidence}</span>
        {p.note && <div className="admin-note">{p.note}</div>}
      </td>
      <td>
        {p.source?.url ? (
          <a href={p.source.url} target="_blank" rel="noopener noreferrer">
            {p.source.title || 'source'}
          </a>
        ) : (
          '—'
        )}
      </td>
      <td>
        <em className={`admin-status admin-status--${p.status}`}>{p.status}</em>
      </td>
      <td className="admin-rw-price-actions">
        {dirty && (
          <button
            type="button"
            className="btn-primary"
            disabled={!(Number(value) > 0)}
            onClick={() => act(() => save.mutateAsync({ value: Number(value) }), 'Saved')}
          >
            Save
          </button>
        )}
        {p.status !== 'approved' && (
          <button
            type="button"
            className="btn-secondary"
            disabled={dirty}
            onClick={() => act(() => status.mutateAsync('approved'), 'Approved')}
          >
            Approve
          </button>
        )}
        {p.status !== 'rejected' && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => act(() => status.mutateAsync('rejected'), 'Rejected')}
          >
            Reject
          </button>
        )}
      </td>
    </tr>
  );
};

const Prices = () => {
  const { data: prices = [], isPending } = useRewindAdminPrices();
  const bulk = useRewindAdminMutation(() => rewindApi.approveHighPrices());
  const bySeries = Object.keys(SERIES_LABEL).map((id) => [
    id,
    prices.filter((p) => p.series === id),
  ]);
  const highDrafts = prices.filter((p) => p.status === 'draft' && p.confidence === 'high').length;
  if (isPending) return <div className="admin-skeleton" />;
  return (
    <>
      <div className="admin-actions">
        <button
          type="button"
          className="btn-secondary"
          disabled={!highDrafts || bulk.isPending}
          onClick={async () => {
            try {
              const r = await bulk.mutateAsync();
              toast.success(`${r.approved} approved`);
            } catch (err) {
              toast.error(errorText(err));
            }
          }}
        >
          Approve all high-confidence prices ({highDrafts})
        </button>
      </div>
      {bySeries.map(([id, rows]) => (
        <section key={id}>
          <h3 className="admin-subhead">{SERIES_LABEL[id]}</h3>
          {rows.length ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Value (₹)</th>
                    <th>As of</th>
                    <th>Confidence</th>
                    <th>Source</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <PriceRow key={p._id} p={p} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="admin-empty">Nothing imported yet.</p>
          )}
        </section>
      ))}
    </>
  );
};

const AdminRewind = () => {
  const { data: summary } = useRewindAdminSummary();
  const [section, setSection] = useState('cards');
  const totals = Object.values(summary?.years || {}).reduce(
    (a, c) => ({ draft: a.draft + c.draft, approved: a.approved + c.approved }),
    { draft: 0, approved: 0 },
  );
  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">CONTENT</p>
      <h2>Rewind</h2>
      <p>
        India, year by year (1995–{summary?.last ?? 2026}). Cards and prices are imported as drafts
        and go public only once approved here. {totals.draft} cards to review, {totals.approved}{' '}
        approved; prices: {summary?.prices?.draft ?? 0} to review, {summary?.prices?.approved ?? 0}{' '}
        approved.
      </p>
      <nav className="admin-subtabs" aria-label="Rewind sections">
        {[
          ['cards', 'Cards'],
          ['prices', 'Prices'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-current={section === id ? 'page' : undefined}
            onClick={() => setSection(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      {section === 'cards' ? (
        summary ? (
          <Cards summary={summary} />
        ) : (
          <div className="admin-skeleton" />
        )
      ) : (
        <Prices />
      )}
    </section>
  );
};

export default AdminRewind;
