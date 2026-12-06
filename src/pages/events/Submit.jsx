import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { eventsApi, useEventTypes } from '../../api/events';
import { useFeatureFlag } from '../../api/config';
import VenuePicker from '../../components/events/VenuePicker';
import { venuePayload, venueProblem, venueReady } from '../../events/venue';
import { dayKey, dayLabel, timesFrom } from '../../events/time';
import { useMapControls } from '../../shell/mapControls';
import { useGroups } from '../../api/groups';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';

const STATUS = {
  draft: 'Waiting for review',
  published: 'On the map',
  rejected: 'Not approved',
  cancelled: 'Cancelled',
};

const MySubmissions = () => {
  const { data = [] } = useQuery({
    queryKey: ['my-submissions'],
    queryFn: eventsApi.mySubmissions,
  });
  if (!data.length) return null;
  return (
    <section className="submit-mine" aria-label="Your submissions">
      <h2>Your submissions</h2>
      <ul>
        {data.map((s) => (
          <li key={s._id}>
            <div>
              <strong>{s.title}</strong>
              <span>
                {dayLabel(dayKey(s.startsAt))} · {s.venueName}
              </span>
              {s.reason && <span className="submit-reason">“{s.reason}”</span>}
            </div>
            {s.status === 'published' ? (
              <Link className={`submit-status submit-status--${s.status}`} to={`/e/${s._id}`}>
                {STATUS[s.status]}
              </Link>
            ) : (
              <span className={`submit-status submit-status--${s.status}`}>{STATUS[s.status]}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};

/**
 * "Submit an event" (spec §13): Google users suggest an event (venue search + pin on the main map,
 * a required source link); it becomes a draft for the admins, and the submitter is told the
 * decision. At most 5 a day.
 */
const SubmitEvent = () => {
  const enabled = useFeatureFlag('eventSubmissions');
  const me = useSelector((s) => s.auth.user);
  const location = useLocation();
  const controls = useMapControls();
  const qc = useQueryClient();
  const { data: types = [] } = useEventTypes();
  const { data: groups = [] } = useGroups();
  // The organising group (Phase 11): one from the list, a new one (reviewed with this event), or none.
  const [groupChoice, setGroupChoice] = useState('');
  const [newGroup, setNewGroup] = useState({ name: '', instagram: '', whatsapp: '' });
  const today = dayKey(new Date());
  const [form, setForm] = useState({
    title: '',
    type: '',
    date: today,
    start: '19:00',
    end: '22:00',
    priceKind: 'unknown',
    amountInr: '',
    priceNote: '',
    sourceUrl: '',
    description: '',
    note: '',
  });
  const [venue, setVenue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const pin = useMemo(
    () => ({ start: (point, onMove) => controls.current?.pickPlace(point, onMove) }),
    [controls],
  );

  if (!enabled) return <Navigate to={{ pathname: '/', search: location.search }} replace />;
  if (!me) {
    return (
      <div className="panel-page submit-page">
        <PanelHead
          kana={VOICE.submit.kana}
          kicker={VOICE.submit.kicker}
          title={VOICE.submit.title}
          accent={VOICE.submit.accent}
          accentColor="var(--noir-events)"
        />
        <p className="text-sm text-slate-600">
          Know something on in Delhi? Sign in, with Google or as a guest, to add it to the map.
        </p>
        <Link
          className="person-preview-cta"
          to={`/login?next=${encodeURIComponent('/events/submit')}`}
        >
          Sign in
        </Link>
      </div>
    );
  }
  const submit = async (e) => {
    e.preventDefault();
    if (!venueReady(venue)) {
      toast.error(venueProblem(venue));
      return;
    }
    const { startsAt, endsAt } = timesFrom(form.date, form.start, form.end);
    setBusy(true);
    try {
      await eventsApi.submit({
        title: form.title.trim(),
        type: form.type,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        ...venuePayload(venue),
        price: {
          kind: form.priceKind,
          amountInr: form.priceKind === 'paid' && form.amountInr ? Number(form.amountInr) : null,
          note: form.priceNote.trim(),
        },
        sourceUrl: form.sourceUrl.trim(),
        description: form.description.trim(),
        note: form.note.trim(),
        ...(groupChoice === 'new' && newGroup.name.trim()
          ? {
              newGroup: {
                name: newGroup.name.trim(),
                links: { instagram: newGroup.instagram.trim(), whatsapp: newGroup.whatsapp.trim() },
              },
            }
          : groupChoice && groupChoice !== 'new'
            ? { group: groupChoice }
            : {}),
      });
      setSent(true);
      setVenue(null);
      setForm((f) => ({ ...f, title: '', sourceUrl: '', description: '', note: '' }));
      setGroupChoice('');
      setNewGroup({ name: '', instagram: '', whatsapp: '' });
      qc.invalidateQueries({ queryKey: ['my-submissions'] });
    } catch (err) {
      const data = err?.response?.data;
      toast.error(data?.message || 'Couldn’t send it. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel-page submit-page">
      <header>
        <PanelHead
          kana={VOICE.submit.kana}
          kicker={VOICE.submit.kicker}
          title={VOICE.submit.title}
          accent={VOICE.submit.accent}
          accentColor="var(--noir-events)"
        />
        <p className="text-xs text-slate-500">
          An admin checks it before it goes on the map. You’ll hear back either way
          {me.role === 'guest'
            ? ', in your notifications (save your dot with Google to get an email too).'
            : '.'}
        </p>
      </header>
      {sent && (
        <p className="submit-sent" role="status">
          Thanks! It’s waiting for review.{' '}
          <button type="button" onClick={() => setSent(false)}>
            Add another
          </button>
        </p>
      )}
      {!sent && (
        <form className="submit-form" onSubmit={submit}>
          <h2 className="submit-section">The event</h2>
          <label>
            What’s on
            <input
              required
              minLength={3}
              maxLength={120}
              value={form.title}
              onChange={set('title')}
              placeholder="A late-night listening party"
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
          <h2 className="submit-section">When</h2>
          <label>
            Date
            <input required type="date" min={today} value={form.date} onChange={set('date')} />
          </label>
          <div className="submit-times">
            <label>
              Starts
              <input required type="time" value={form.start} onChange={set('start')} />
            </label>
            <label>
              Ends
              <input required type="time" value={form.end} onChange={set('end')} />
            </label>
          </div>
          <p className="venue-note">India time. An end before the start means after midnight.</p>
          <h2 className="submit-section">Where</h2>
          <VenuePicker label="Where" value={venue} onChange={setVenue} pin={pin} />
          <h2 className="submit-section">More details</h2>
          <div className="submit-row">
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
                <input
                  type="number"
                  min="0"
                  max="1000000"
                  value={form.amountInr}
                  onChange={set('amountInr')}
                />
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
            Source link
            <input
              required
              type="url"
              value={form.sourceUrl}
              onChange={set('sourceUrl')}
              placeholder="Instagram post, ticket page…"
            />
          </label>
          <label>
            Organising group (optional)
            <select value={groupChoice} onChange={(e) => setGroupChoice(e.target.value)}>
              <option value="">Not sure / none</option>
              {groups.map((g) => (
                <option key={g.slug} value={g._id}>
                  {g.emoji} {g.name}
                </option>
              ))}
              <option value="new">+ A group that isn’t listed</option>
            </select>
          </label>
          {groupChoice === 'new' && (
            <div className="submit-new-group">
              <label>
                Group name
                <input
                  required
                  maxLength={80}
                  value={newGroup.name}
                  onChange={(e) => setNewGroup((g) => ({ ...g, name: e.target.value }))}
                  placeholder="e.g. Delhi Run Crew"
                />
              </label>
              <label>
                Their Instagram (optional)
                <input
                  value={newGroup.instagram}
                  onChange={(e) => setNewGroup((g) => ({ ...g, instagram: e.target.value }))}
                  placeholder="@handle"
                />
              </label>
              <label>
                WhatsApp group link (optional)
                <input
                  type="url"
                  value={newGroup.whatsapp}
                  onChange={(e) => setNewGroup((g) => ({ ...g, whatsapp: e.target.value }))}
                  placeholder="https://chat.whatsapp.com/…"
                />
              </label>
              <p className="venue-note">Reviewed together with your event.</p>
            </div>
          )}
          <label>
            Details (optional)
            <textarea
              rows={3}
              maxLength={3000}
              value={form.description}
              onChange={set('description')}
            />
          </label>
          <label>
            Note to the admin (optional)
            <textarea rows={2} maxLength={500} value={form.note} onChange={set('note')} />
          </label>
          <button type="submit" className="submit-send" disabled={busy}>
            {busy ? 'Sending…' : 'Send for review'}
          </button>
        </form>
      )}
      <MySubmissions />
    </div>
  );
};

export default SubmitEvent;
