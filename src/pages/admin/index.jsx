import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { eventsApi, useEventTypes, usePublicEvents } from '../../api/events';
import './admin.css';

const Admin = () => {
  const queryClient = useQueryClient();
  const { data: types = [] } = useEventTypes();
  const { data: events = [] } = usePublicEvents();
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [event, setEvent] = useState({
    title: '',
    description: '',
    type: '',
    startsAt: '',
    endsAt: '',
    venueName: '',
    area: '',
    lng: '77.2090',
    lat: '28.6139',
    priceKind: 'free',
    amountInr: '',
    sourceUrl: '',
  });
  const [type, setType] = useState({ name: '', emoji: '✨', color: '#ef7396' });
  const [typeDrafts, setTypeDrafts] = useState({});
  const update = (key) => (e) => setEvent((current) => ({ ...current, [key]: e.target.value }));
  const submitEvent = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        ...event,
        startsAt: new Date(event.startsAt).toISOString(),
        endsAt: new Date(event.endsAt).toISOString(),
        price: {
          kind: event.priceKind,
          amountInr: event.amountInr ? Number(event.amountInr) : null,
        },
      };
      if (editingId) await eventsApi.update(editingId, payload);
      else await eventsApi.create(payload);
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      setEvent((current) => ({
        ...current,
        title: '',
        description: '',
        startsAt: '',
        endsAt: '',
        venueName: '',
        area: '',
      }));
      setEditingId(null);
      toast.success(editingId ? 'Event changes saved' : 'Event published on the globe');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not publish event');
    } finally {
      setBusy(false);
    }
  };
  const editEvent = (item) => {
    const localValue = (value) => {
      const date = new Date(value);
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      return date.toISOString().slice(0, 16);
    };
    setEditingId(item._id);
    setEvent({
      title: item.title,
      description: item.description || '',
      type: item.type?._id || '',
      startsAt: localValue(item.startsAt),
      endsAt: localValue(item.endsAt),
      venueName: item.venueName,
      area: item.area,
      lng: String(item.location.coordinates[0]),
      lat: String(item.location.coordinates[1]),
      priceKind: item.price?.kind || 'unknown',
      amountInr: item.price?.amountInr || '',
      sourceUrl: item.sourceUrl || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const cancelEvent = async (id) => {
    try {
      await eventsApi.cancel(id);
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      toast.success('Event cancelled');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not cancel event');
    }
  };
  const submitType = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await eventsApi.createType(type);
      await queryClient.invalidateQueries({ queryKey: ['event-types'] });
      setEvent((current) => ({ ...current, type: created._id }));
      setType({ name: '', emoji: '✨', color: '#ef7396' });
      toast.success('Event type added');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add event type');
    } finally {
      setBusy(false);
    }
  };
  const saveType = async (item) => {
    const draft = typeDrafts[item._id] || item;
    try {
      await eventsApi.updateType(item._id, {
        name: draft.name,
        emoji: draft.emoji,
        color: draft.color,
      });
      await queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update event type');
    }
  };
  const archiveType = async (item) => {
    try {
      await eventsApi.updateType(item._id, { active: false });
      await queryClient.invalidateQueries({ queryKey: ['event-types'] });
      toast.success('Event type archived');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not archive event type');
    }
  };
  return (
    <main className="admin-page">
      <header>
        <Link to="/" aria-label="Back to globe">
          ← Back to globe
        </Link>
        <div>
          <p>SHADES · ADMIN</p>
          <h1>Make a plan happen.</h1>
          <span>Keep the city calendar warm, useful, and up to date.</span>
        </div>
      </header>
      <div className="admin-grid">
        <section className="admin-card">
          <p className="admin-kicker">01 · MASTER DATA</p>
          <h2>Event types</h2>
          <p>These become the live filters on the public globe.</p>
          <div className="admin-type-list">
            {types.map((item) => {
              const draft = typeDrafts[item._id] || item;
              return (
                <div
                  className="admin-type-row"
                  key={item._id}
                  style={{ '--type-color': draft.color }}
                >
                  <label aria-label="Event type name">
                    <input
                      value={draft.name}
                      onChange={(e) =>
                        setTypeDrafts((all) => ({
                          ...all,
                          [item._id]: { ...draft, name: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label aria-label="Event type emoji">
                    <input
                      value={draft.emoji}
                      maxLength="8"
                      onChange={(e) =>
                        setTypeDrafts((all) => ({
                          ...all,
                          [item._id]: { ...draft, emoji: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <label aria-label="Event type colour">
                    <input
                      type="color"
                      value={draft.color}
                      onChange={(e) =>
                        setTypeDrafts((all) => ({
                          ...all,
                          [item._id]: { ...draft, color: e.target.value },
                        }))
                      }
                    />
                  </label>
                  <button type="button" onClick={() => saveType(item)}>
                    Save
                  </button>
                  <button type="button" className="admin-archive" onClick={() => archiveType(item)}>
                    Archive
                  </button>
                </div>
              );
            })}
          </div>
          <form onSubmit={submitType}>
            <label>
              Type name
              <input
                required
                value={type.name}
                onChange={(e) => setType({ ...type, name: e.target.value })}
                placeholder="e.g. Live music"
              />
            </label>
            <div className="admin-inline">
              <label>
                Emoji
                <input
                  value={type.emoji}
                  maxLength="8"
                  onChange={(e) => setType({ ...type, emoji: e.target.value })}
                />
              </label>
              <label>
                Colour
                <input
                  type="color"
                  value={type.color}
                  onChange={(e) => setType({ ...type, color: e.target.value })}
                />
              </label>
            </div>
            <button disabled={busy}>Add event type</button>
          </form>
        </section>
        <section className="admin-card">
          <p className="admin-kicker">02 · PUBLISH</p>
          <h2>{editingId ? 'Edit this event' : 'Add an event'}</h2>
          <p>Events appear to everyone until they end today, in India time.</p>
          <form onSubmit={submitEvent} className="admin-event-form">
            <label>
              Event name
              <input
                required
                maxLength="120"
                value={event.title}
                onChange={update('title')}
                placeholder="A late-night listening party"
              />
            </label>
            <label>
              Type
              <select required value={event.type} onChange={update('type')}>
                <option value="">Choose a type</option>
                {types.map((item) => (
                  <option value={item._id} key={item._id}>
                    {item.emoji} {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              What’s the plan?
              <textarea
                maxLength="3000"
                value={event.description}
                onChange={update('description')}
                rows="3"
              />
            </label>
            <div className="admin-inline">
              <label>
                Starts
                <input
                  required
                  type="datetime-local"
                  value={event.startsAt}
                  onChange={update('startsAt')}
                />
              </label>
              <label>
                Ends
                <input
                  required
                  type="datetime-local"
                  value={event.endsAt}
                  onChange={update('endsAt')}
                />
              </label>
            </div>
            <div className="admin-inline">
              <label>
                Venue
                <input required value={event.venueName} onChange={update('venueName')} />
              </label>
              <label>
                Area
                <input
                  required
                  value={event.area}
                  onChange={update('area')}
                  placeholder="Hauz Khas"
                />
              </label>
            </div>
            <div className="admin-inline">
              <label>
                Longitude
                <input
                  required
                  type="number"
                  step="any"
                  value={event.lng}
                  onChange={update('lng')}
                />
              </label>
              <label>
                Latitude
                <input
                  required
                  type="number"
                  step="any"
                  value={event.lat}
                  onChange={update('lat')}
                />
              </label>
            </div>
            <div className="admin-inline">
              <label>
                Entry
                <select value={event.priceKind} onChange={update('priceKind')}>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                  <option value="unknown">Not sure</option>
                </select>
              </label>
              {event.priceKind === 'paid' && (
                <label>
                  Price in ₹
                  <input
                    type="number"
                    min="0"
                    value={event.amountInr}
                    onChange={update('amountInr')}
                  />
                </label>
              )}
            </div>
            <label>
              Event link (optional)
              <input
                type="url"
                value={event.sourceUrl}
                onChange={update('sourceUrl')}
                placeholder="https://…"
              />
            </label>
            <button disabled={busy || !types.length}>
              {busy ? 'Saving…' : editingId ? 'Save changes' : 'Publish event'}
            </button>
          </form>
        </section>
      </div>
      <section className="admin-card admin-current">
        <p className="admin-kicker">03 · TODAY IN DELHI</p>
        <h2>Published events</h2>
        {events.length ? (
          <div className="admin-event-list">
            {events.map((item) => (
              <article key={item._id}>
                <div>
                  <strong>{item.title}</strong>
                  <span>
                    {item.type?.emoji} {item.type?.name} · {item.area}
                  </span>
                </div>
                <button type="button" onClick={() => editEvent(item)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="admin-cancel"
                  onClick={() => cancelEvent(item._id)}
                >
                  Cancel
                </button>
              </article>
            ))}
          </div>
        ) : (
          <p>No published events today yet.</p>
        )}
      </section>
    </main>
  );
};
export default Admin;
