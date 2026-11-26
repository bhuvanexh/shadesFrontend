import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { eventsApi } from '../../api/events';

const SHADES = [
  ['music', 'Music'],
  ['film', 'Film'],
  ['books', 'Books'],
  ['other', 'Other'],
];

/** Event types: name, emoji, colour, shade, archive (spec §13, §14). */
const AdminTypes = () => {
  const qc = useQueryClient();
  const { data: types = [] } = useQuery({
    queryKey: ['admin', 'types'],
    queryFn: eventsApi.adminTypes,
  });
  const [drafts, setDrafts] = useState({});
  const [next, setNext] = useState({ name: '', emoji: '✨', color: '#ef7396', shade: 'other' });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'types'] });
    qc.invalidateQueries({ queryKey: ['event-types'] });
    qc.invalidateQueries({ queryKey: ['events'] });
  };
  const act = async (fn, msg) => {
    try {
      await fn();
      refresh();
      toast.success(msg);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work');
    }
  };
  const edit = (item, key, value) =>
    setDrafts((all) => ({ ...all, [item._id]: { ...(all[item._id] || item), [key]: value } }));

  return (
    <section className="admin-card admin-wide">
      <p className="admin-kicker">MASTER DATA</p>
      <h2>Event types</h2>
      <p>
        The kinds of plan people filter by on the events globe. Only types with plans in the next 30
        days show up as filters there. (The shade is kept for the admin charts.)
      </p>
      <div className="admin-type-list">
        {types.map((item) => {
          const d = drafts[item._id] || item;
          return (
            <div
              className="admin-type-row admin-type-row--shade"
              key={item._id}
              data-archived={!item.active}
              style={{ '--type-color': d.color }}
            >
              <label aria-label="Event type name">
                <input value={d.name} onChange={(e) => edit(item, 'name', e.target.value)} />
              </label>
              <label aria-label="Event type emoji">
                <input
                  value={d.emoji}
                  maxLength="8"
                  onChange={(e) => edit(item, 'emoji', e.target.value)}
                />
              </label>
              <label aria-label="Event type colour">
                <input
                  type="color"
                  value={d.color}
                  onChange={(e) => edit(item, 'color', e.target.value)}
                />
              </label>
              <label aria-label="Event type shade">
                <select value={d.shade} onChange={(e) => edit(item, 'shade', e.target.value)}>
                  {SHADES.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() =>
                  act(
                    () =>
                      eventsApi.updateType(item._id, {
                        name: d.name,
                        emoji: d.emoji,
                        color: d.color,
                        shade: d.shade,
                      }),
                    'Event type saved',
                  )
                }
              >
                Save
              </button>
              <button
                type="button"
                className="admin-archive"
                onClick={() =>
                  act(
                    () => eventsApi.updateType(item._id, { active: !item.active }),
                    item.active ? 'Archived' : 'Restored',
                  )
                }
              >
                {item.active ? 'Archive' : 'Restore'}
              </button>
            </div>
          );
        })}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          act(async () => {
            await eventsApi.createType(next);
            setNext({ name: '', emoji: '✨', color: '#ef7396', shade: 'other' });
          }, 'Event type added');
        }}
      >
        <div className="admin-inline admin-inline-4">
          <label>
            Type name
            <input
              required
              value={next.name}
              onChange={(e) => setNext({ ...next, name: e.target.value })}
              placeholder="e.g. Live music"
            />
          </label>
          <label>
            Emoji
            <input
              value={next.emoji}
              maxLength="8"
              onChange={(e) => setNext({ ...next, emoji: e.target.value })}
            />
          </label>
          <label>
            Colour
            <input
              type="color"
              value={next.color}
              onChange={(e) => setNext({ ...next, color: e.target.value })}
            />
          </label>
          <label>
            Shade
            <select
              value={next.shade}
              onChange={(e) => setNext({ ...next, shade: e.target.value })}
            >
              {SHADES.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit">Add event type</button>
      </form>
    </section>
  );
};

export default AdminTypes;
