import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useEvents } from '../../api/events';
import { errorText, playApi } from '../../api/play';
import track, { EVENTS } from '../../analytics/track';
import { playTick } from '../../audio/player';
import { useEventsShell } from '../../shell/events/EventsContext';
import { priceLabel, whenLabel } from '../../events/format';
import { dealPlans, metroForEvent } from '../../events/weekendLogic';
import PanelHead from '../../components/layout/PanelHead';
import VOICE from '../../theme/voice';
import './weekend.css';

const CHOICES = {
  win: [
    ['today', 'today'],
    ['weekend', 'this weekend'],
    ['week', 'this week'],
  ],
  budget: [
    ['any', 'any price'],
    ['free', 'free'],
    ['under500', 'under ₹500'],
  ],
  corridor: [
    ['any', 'anywhere'],
    ['south', 'south delhi'],
    ['yellow', 'the yellow line'],
    ['central_blue', 'central delhi'],
  ],
};
const START = { win: 'weekend', budget: 'any', corridor: 'any', seen: [] };
// Kept while the app is open, so coming back from a plan shows the same three.
let last = START;

/** A word in the sentence that opens the phone's own picker. */
const Word = ({ label, value, options, onChange }) => (
  <label className="wk-word">
    <span aria-hidden="true">{options.find(([id]) => id === value)[1]}</span>
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([id, text]) => (
        <option key={id} value={id}>
          {text}
        </option>
      ))}
    </select>
  </label>
);

/** Fix my weekend (/roulette, spec §7.1): three plans, and a vote if the group can’t agree. */
const Weekend = () => {
  const ctx = useEventsShell();
  const navigate = useNavigate();
  const [ask, setAsk] = useState(last);
  useEffect(() => {
    last = ask;
  }, [ask]);

  const query = useEvents(ask.win);
  const upcoming = useEvents('upcoming');
  // Only plans you can still make.
  const [now] = useState(Date.now);
  const { events, thin } = useMemo(() => {
    const ahead = (list = []) =>
      list
        .filter((e) => new Date(e.startsAt).getTime() > now)
        .map((e) => ({ ...e, id: String(e._id) }));
    const asked = ahead(query.data);
    return asked.length
      ? { events: asked, thin: false }
      : { events: ahead(upcoming.data), thin: true };
  }, [query.data, upcoming.data, now]);
  const { plans, more } = useMemo(() => dealPlans(events, ask), [events, ask]);

  const change = (key) => (value) => {
    playTick();
    setAsk((a) => ({ ...a, [key]: value, seen: [] }));
  };
  const again = () => {
    playTick();
    setAsk((a) => ({ ...a, seen: more ? [...a.seen, ...plans.map((p) => p.id)] : [] }));
  };

  // Send these to the group chat: everyone taps one, nobody signs up (Phase 55).
  const [asking, setAsking] = useState(false);
  const askGroup = async () => {
    setAsking(true);
    try {
      const { code } = await playApi.startVote(plans.map((p) => p.id));
      track(EVENTS.VOTE_STARTED);
      navigate(`/v/${code}`);
    } catch (err) {
      toast.error(errorText(err));
      setAsking(false);
    }
  };

  return (
    <div className="panel-page wk">
      <PanelHead {...VOICE.weekend} accentColor="var(--noir-events)" />
      <p className="wk-ask">
        Three plans for{' '}
        <Word label="When" value={ask.win} options={CHOICES.win} onChange={change('win')} />,{' '}
        <Word
          label="Price"
          value={ask.budget}
          options={CHOICES.budget}
          onChange={change('budget')}
        />
        ,{' '}
        <Word
          label="Where"
          value={ask.corridor}
          options={CHOICES.corridor}
          onChange={change('corridor')}
        />
        .
      </p>

      {query.isPending ? (
        <p className="wk-note" role="status">
          Looking…
        </p>
      ) : (
        <>
          {thin && plans.length > 0 && (
            <p className="wk-note">Nothing on then yet. Here’s what’s coming up.</p>
          )}
          {plans.length === 0 && (
            <p className="wk-note" role="status">
              Nothing like that right now.{' '}
              <button type="button" onClick={() => setAsk({ ...START, win: 'week' })}>
                Show anything this week
              </button>
            </p>
          )}
          <ol className="tubes" key={plans.map((p) => p.id).join()} aria-label="Three plans">
            {plans.map((ev, i) => {
              const metro = metroForEvent(ev);
              const price = priceLabel(ev.price?.kind, ev.price?.amountInr, ev.price?.note);
              return (
                <li key={ev.id} style={{ '--i': i }}>
                  <Link
                    to={{ pathname: `/e/${encodeURIComponent(ev.id)}`, search: ctx.search }}
                    state={{ backTo: 'roulette' }}
                    className="tube is-plan"
                    style={{ '--tube': 'var(--noir-events)' }}
                  >
                    <em>
                      {whenLabel(ev.startsAt, ctx.now)}
                      {price && <b>{price}</b>}
                    </em>
                    <strong>{ev.title}</strong>
                    <span>
                      {ev.venueName || ev.area}
                      {metro && (
                        <i className="wk-metro" style={{ '--line': metro.color }}>
                          {metro.label}
                        </i>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {plans.length > 0 && (
            <div className="wk-actions">
              {plans.length > 1 && (
                <button type="button" className="btn-primary" disabled={asking} onClick={askGroup}>
                  Let the group vote
                </button>
              )}
              {(more || ask.seen.length > 0) && (
                <button type="button" className="btn-secondary" onClick={again}>
                  Show me others
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Weekend;
