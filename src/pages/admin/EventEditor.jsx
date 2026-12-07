import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { eventsApi, useEventTypes } from '../../api/events';
import VenuePicker from '../../components/events/VenuePicker';
import { venuePayload, venueProblem, venueReady } from '../../events/venue';
import { WEEKDAYS, dayKey, dayLabel, timesFrom, toIstParts, weekdayOf } from '../../events/time';
import Duplicates from './Duplicates';
import { useAdminGroups } from '../../api/groups';
import { draftsApi } from '../../api/drafts';
import { mapsUrl } from '../../events/coordinates';
import {
  PLACE_SOURCE_LABELS,
  draftToForm,
  draftVenue,
  formToDraftFields,
  suggestionToVenue,
} from './draftForm';

const EMPTY = {
  title: '',
  type: '',
  description: '',
  date: dayKey(new Date()),
  start: '19:00',
  end: '22:00',
  repeat: false,
  weekdays: [],
  until: '',
  priceKind: 'unknown',
  amountInr: '',
  priceNote: '', // missing here, so Submit threw on a new event (Phase 38d)
  sourceUrl: '',
  status: 'published',
  group: '',
};

const fromEvent = (e) => {
  const s = toIstParts(e.startsAt);
  return {
    title: e.title,
    type: e.type?._id || '',
    description: e.description || '',
    date: s.date,
    start: s.time,
    end: toIstParts(e.endsAt).time,
    repeat: Boolean(e.recurrence?.weekdays?.length),
    weekdays: e.recurrence?.weekdays || [],
    until: e.recurrence?.until || '',
    priceKind: e.price?.kind || 'unknown',
    amountInr: e.price?.amountInr ?? '',
    priceNote: e.price?.note || '',
    sourceUrl: e.sourceUrl || '',
    status: e.status,
    group: e.group?._id || '',
  };
};

const venueOf = (e) => ({
  ...(e.venue?._id ? { venueId: e.venue._id } : {}),
  place: {
    name: e.venueName,
    area: e.area,
    areaKey: e.areaKey || null,
    address: e.address || '',
    // An approximate event's point is only its area's centre: keep it unset until a pin or link.
    ...(e.approximate || !e.location?.coordinates
      ? {}
      : { lng: e.location.coordinates[0], lat: e.location.coordinates[1] }),
    source: e.venue ? 'saved' : e.approximate ? 'manual' : 'pin',
  },
});

/** Dates of a weekly event, each cancellable on its own (spec §13 exceptions). */
const SeriesDates = ({ event, onChange }) => {
  const act = async (fn, msg) => {
    try {
      onChange(await fn());
      toast.success(msg);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    }
  };
  if (!event.dates?.length) return null;
  return (
    <section className="admin-dates" aria-label="Upcoming dates">
      <h3>Next dates</h3>
      <ul>
        {event.dates.map((d) => (
          <li key={d.date} data-cancelled={d.cancelled}>
            <span>{dayLabel(d.date)}</span>
            {d.cancelled ? (
              <button
                type="button"
                onClick={() => act(() => eventsApi.restoreDate(event._id, d.date), 'Date restored')}
              >
                Restore
              </button>
            ) : (
              <button
                type="button"
                className="admin-cancel"
                onClick={() =>
                  act(
                    () => eventsApi.cancelDate(event._id, d.date),
                    `${dayLabel(d.date)} cancelled`,
                  )
                }
              >
                Cancel this date
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

/**
 * Where the AI thinks the venue is (Phase 31): one tap makes it the spot. Only the area is known
 * for an "area" suggestion, which is not an exact spot, so it offers no button (Phase 35): check
 * the suggestion in Google Maps and paste coordinates instead.
 */
const SuggestedSpot = ({ place, onUse }) => {
  if (!place) return null;
  const exact = place.source !== 'area' && Number.isFinite(place.lng) && Number.isFinite(place.lat);
  return (
    <div className="admin-note admin-suggest" role="group" aria-label="Suggested spot">
      <strong>Suggested spot</strong> ({PLACE_SOURCE_LABELS[place.source] || place.source},{' '}
      {place.confidence} confidence): {place.name || place.area}
      {place.label ? ` · ${place.label}` : place.address ? ` · ${place.address}` : ''}
      {place.attribution && <span> · {place.attribution}</span>}
      {exact ? (
        <div className="admin-actions">
          <button type="button" className="admin-cancel" onClick={onUse}>
            Use this spot
          </button>
          <a href={mapsUrl(place)} target="_blank" rel="noreferrer noopener">
            Check it in Google Maps ↗
          </a>
        </div>
      ) : (
        <p>Only the area is known: paste the venue’s coordinates or Google Maps link below.</p>
      )}
    </div>
  );
};

/**
 * Create or edit an event (spec §14): venue search, pasted coordinates or a Google Maps link, the
 * saved venues library (Phase 35: no pin map), and a weekly repeat. `approving`: a submission being edited before
 * approval. `draft`: an AI draft (Phase 31) being checked before it's published.
 */
const EventEditor = ({ id, approving = false, draft = null, onDone }) => {
  const qc = useQueryClient();
  const { data: types = [] } = useEventTypes();
  const { data: groups = [] } = useAdminGroups();
  // A suggested (pending) group rides along with an approval unless the admin changes it.
  const [groupTouched, setGroupTouched] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [venue, setVenue] = useState(null);
  const [venueTouched, setVenueTouched] = useState(false);
  const [saveVenue, setSaveVenue] = useState(true);
  const [busy, setBusy] = useState(false);
  const existing = useQuery({
    queryKey: ['admin', 'event', id],
    queryFn: () => eventsApi.adminGet(id),
    enabled: Boolean(id),
  });
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    if (!existing.data) return;
    setDetail(existing.data);
    setForm(fromEvent(existing.data));
    setVenue(venueOf(existing.data));
    setSaveVenue(!approving);
  }, [existing.data, approving]);

  useEffect(() => {
    if (!draft) return;
    setForm(draftToForm(draft));
    setVenue(draftVenue(draft));
    setSaveVenue(true);
  }, [draft]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggleDay = (d) =>
    setForm((f) => ({
      ...f,
      weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d],
    }));
  // Approving puts it on the map: it needs an exact spot (a listed place, a link or coordinates), not just
  // the area its submitter typed or picked. The server checks it too.
  const hasSpot = Boolean(venue?.venueId) || Number.isFinite(venue?.place?.lng);
  const needsSpot = (approving || Boolean(draft)) && Boolean(venue?.place) && !hasSpot;

  const submit = async (e) => {
    e.preventDefault();
    if (!venueReady(venue, { admin: true })) {
      toast.error(venueProblem(venue, { admin: true }));
      return;
    }
    if (form.repeat && !form.weekdays.length) {
      toast.error('Choose the weekdays it repeats on.');
      return;
    }
    const { startsAt, endsAt } = timesFrom(form.date, form.start, form.end);
    const body = {
      title: (form.title || '').trim(),
      type: form.type,
      description: (form.description || '').trim(),
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      recurrence: form.repeat
        ? { weekdays: [...form.weekdays].sort(), until: form.until || null }
        : null,
      price: {
        kind: form.priceKind,
        amountInr:
          form.priceKind === 'paid' && form.amountInr !== '' ? Number(form.amountInr) : null,
        note: (form.priceNote || '').trim(),
      },
      sourceUrl: (form.sourceUrl || '').trim(),
      ...(!id || groupTouched ? { group: form.group || null } : {}),
      ...(id && !venueTouched ? {} : venuePayload(venue)),
      ...(venue?.place && !venue.venueId ? { saveVenue } : {}),
    };
    setBusy(true);
    try {
      if (draft) {
        await draftsApi.publish(draft._id, body);
        toast.success('Published on the map');
      } else if (approving) {
        const { saveVenue: sv, ...edits } = body;
        await eventsApi.approve(id, { edits, saveVenue: Boolean(sv) });
        toast.success('Approved and on the map. The submitter has been told.');
      } else if (id) {
        await eventsApi.update(id, body);
        toast.success('Changes saved');
      } else {
        await eventsApi.create({ ...body, status: form.status });
        toast.success(form.status === 'draft' ? 'Saved as a draft' : 'Published on the map');
      }
      qc.invalidateQueries({ queryKey: ['admin'] });
      qc.invalidateQueries({ queryKey: ['events'] });
      onDone();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t save the event');
    } finally {
      setBusy(false);
    }
  };

  // AI drafts: keep the edits without publishing.
  const saveDraft = async () => {
    setBusy(true);
    try {
      await draftsApi.update(draft._id, formToDraftFields(form, venue));
      qc.invalidateQueries({ queryKey: ['admin', 'drafts'] });
      toast.success('Draft saved');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t save the draft');
    } finally {
      setBusy(false);
    }
  };

  if (id && existing.isLoading)
    return <section className="admin-card admin-wide">Loading…</section>;
  const firstDay = weekdayOf(form.date);

  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">
        {draft ? 'AI DRAFT' : approving ? 'REVIEW' : id ? 'EDIT' : 'PUBLISH'}
      </p>
      <h2>
        {draft
          ? 'Check, then publish'
          : approving
            ? 'Edit, then approve'
            : id
              ? 'Edit this event'
              : 'Add an event'}
      </h2>
      {approving && detail?.submitterNote && (
        <p className="admin-note">
          Note from @{detail.submittedBy?.username}: “{detail.submitterNote}”
        </p>
      )}
      {approving && <Duplicates eventId={id} />}
      <div className="admin-editor">
        <form onSubmit={submit} className="admin-event-form">
          <label>
            Event name
            <input
              required
              minLength={3}
              maxLength={120}
              value={form.title}
              onChange={set('title')}
            />
          </label>
          <label>
            Type
            <select required value={form.type} onChange={set('type')}>
              <option value="">Choose a type</option>
              {types.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.emoji} {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Organising group
            <select
              value={form.group}
              onChange={(e) => {
                setGroupTouched(true);
                setForm((f) => ({ ...f, group: e.target.value }));
              }}
            >
              <option value="">No group</option>
              {groups
                .filter((g) => g.status === 'active' || g._id === form.group)
                .map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.emoji} {g.name}
                    {g.status === 'pending' ? ' (suggested, goes live on approval)' : ''}
                  </option>
                ))}
            </select>
          </label>
          <label>
            What’s the plan?
            <textarea
              rows={3}
              maxLength={3000}
              value={form.description}
              onChange={set('description')}
            />
          </label>
          <div className="admin-inline admin-inline-3">
            <label>
              {form.repeat ? 'First date' : 'Date'}
              <input required type="date" value={form.date} onChange={set('date')} />
            </label>
            <label>
              Starts
              <input required type="time" value={form.start} onChange={set('start')} />
            </label>
            <label>
              Ends
              <input required type="time" value={form.end} onChange={set('end')} />
            </label>
          </div>
          <p className="admin-note">India time. An end before the start means after midnight.</p>

          <fieldset className="admin-repeat">
            <legend>Repeat</legend>
            <label className="admin-check">
              <input
                type="checkbox"
                checked={form.repeat}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    repeat: e.target.checked,
                    weekdays: e.target.checked && !f.weekdays.length ? [firstDay] : f.weekdays,
                  }))
                }
              />
              Every week
            </label>
            {form.repeat && (
              <>
                <div className="admin-weekdays" role="group" aria-label="Repeats on">
                  {WEEKDAYS.map((name, d) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={form.weekdays.includes(d)}
                      onClick={() => toggleDay(d)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <label>
                  Ends on (optional)
                  <input type="date" min={form.date} value={form.until} onChange={set('until')} />
                </label>
              </>
            )}
          </fieldset>

          <div className="admin-inline">
            <label>
              Entry
              <select value={form.priceKind} onChange={set('priceKind')}>
                <option value="free">Free</option>
                <option value="paid">Paid</option>
                <option value="unknown">Not sure</option>
              </select>
            </label>
            {form.priceKind === 'paid' && (
              <label>
                Price in ₹
                <input type="number" min="0" value={form.amountInr} onChange={set('amountInr')} />
              </label>
            )}
          </div>
          <label>
            Price details (optional)
            <input
              maxLength={80}
              value={form.priceNote}
              onChange={set('priceNote')}
              placeholder="e.g. ₹500–₹1,000 · Monthly pass ₹399"
            />
          </label>
          <label>
            Event link {approving ? '' : '(optional)'}
            <input
              type="url"
              value={form.sourceUrl}
              onChange={set('sourceUrl')}
              placeholder="https://…"
            />
          </label>
          {!id && !draft && (
            <label>
              Status
              <select value={form.status} onChange={set('status')}>
                <option value="published">Publish now</option>
                <option value="draft">Save as draft</option>
              </select>
            </label>
          )}
          {needsSpot && (
            <p className="venue-error" role="status">
              {draft ? 'Publish' : 'Approve'} is waiting for the map spot: paste coordinates or a
              Google Maps link, pick a listed venue, or use the suggested spot (right column).
            </p>
          )}
          <button type="submit" disabled={busy || !types.length || needsSpot}>
            {busy
              ? 'Saving…'
              : draft
                ? 'Publish'
                : approving
                  ? 'Approve'
                  : id
                    ? 'Save changes'
                    : 'Save event'}
          </button>
          {draft && (
            <button type="button" className="admin-cancel" disabled={busy} onClick={saveDraft}>
              Save draft
            </button>
          )}
        </form>

        <div className="admin-venue">
          {draft && (
            <SuggestedSpot
              place={draft.meta?.place}
              onUse={() => {
                const v = suggestionToVenue(draft.meta?.place, draft.fields);
                if (v) {
                  setVenue(v);
                  setVenueTouched(true);
                }
              }}
            />
          )}
          <VenuePicker
            admin
            value={venue}
            onChange={(v) => {
              setVenue(v);
              setVenueTouched(true);
            }}
            openWhen={needsSpot}
          />
          {needsSpot && !draft && (
            <p className="venue-error" role="status">
              {detail?.location
                ? `Typed in by the submitter: the map spot is only the centre of ${detail.area}.`
                : 'Typed in by the submitter: it has no map spot yet.'}{' '}
              Use the address ({detail?.address || venue?.place?.address}) to find it in Google
              Maps, then paste its coordinates or link above.
            </p>
          )}
          {venue?.place && !venue.venueId && Number.isFinite(venue.place.lng) && (
            <label className="admin-check">
              <input
                type="checkbox"
                checked={saveVenue}
                onChange={(e) => setSaveVenue(e.target.checked)}
              />
              Save this place to the venues library
            </label>
          )}
          {detail?.recurrence && (
            <SeriesDates
              event={detail}
              onChange={(d) => {
                setDetail(d);
                qc.invalidateQueries({ queryKey: ['events'] });
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
};

export default EventEditor;
