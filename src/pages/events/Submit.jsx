import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { eventsApi, useEventTypes } from '../../api/events';
import { useFeatureFlag } from '../../api/config';
import VenuePicker from '../../components/events/VenuePicker';
import { venuePayload, venueReady } from '../../events/venue';
import { dayKey, dayLabel, timesFrom } from '../../events/time';
import { useMapControls } from '../../shell/mapControls';
import { usePanel } from '../../shell/panelContext';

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
  const panel = usePanel();
  const qc = useQueryClient();
  const { data: types = [] } = useEventTypes();
  const today = dayKey(new Date());
  const [form, setForm] = useState({
    title: '',
    type: '',
    date: today,
    start: '19:00',
    end: '22:00',
    priceKind: 'unknown',
    amountInr: '',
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
        <h1 className="font-display text-2xl">Submit an event</h1>
        <p className="text-sm text-slate-600">
          Know something on in Delhi? Sign in with Google to add it to the map.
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
  if (me.role === 'guest') {
    return (
      <div className="panel-page submit-page">
        <h1 className="font-display text-2xl">Submit an event</h1>
        <p className="text-sm text-slate-600">
          Submitting events needs a Google account, so we can tell you when it’s reviewed. Save your
          dot with Google from your account page.
        </p>
        <Link className="person-preview-cta" to="/me">
          Save my dot with Google
        </Link>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!venueReady(venue)) {
      toast.error('Pick the venue: search for it or drop a pin.');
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
        },
        sourceUrl: form.sourceUrl.trim(),
        description: form.description.trim(),
        note: form.note.trim(),
      });
      setSent(true);
      setVenue(null);
      setForm((f) => ({ ...f, title: '', sourceUrl: '', description: '', note: '' }));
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
        <h1 className="font-display text-2xl leading-none">Submit an event</h1>
        <p className="text-xs text-slate-500">
          An admin checks it before it goes on the map. You’ll hear back either way.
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
          <div className="submit-row">
            <label>
              Date
              <input required type="date" min={today} value={form.date} onChange={set('date')} />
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
          <p className="venue-note">India time. An end before the start means after midnight.</p>
          <VenuePicker
            value={venue}
            onChange={setVenue}
            pin={pin}
            onPlacing={() => panel.setSnap('peek')}
          />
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
