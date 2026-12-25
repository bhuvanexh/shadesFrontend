import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Dices, MapPin, Share2, Ticket, Users } from 'lucide-react';
import { useEvents } from '../../api/events';
import { errorText, playApi } from '../../api/play';
import { shareLink } from '../../api/share';
import track, { EVENTS } from '../../analytics/track';
import { playTick } from '../../audio/player';
import { useEventsShell } from '../../shell/events/EventsContext';
import { priceLabel, whenLabel } from '../../events/format';
import { dealWeekendTickets, metroForEvent } from '../../events/rouletteLogic';
import SoloLobbyBox from '../../components/events/SoloLobbyBox';
import './roulette.css';

const WINDOWS = [
  { id: 'today', label: 'Tonight' },
  { id: 'weekend', label: 'Weekend' },
  { id: 'week', label: '7 Days' },
];
const BUDGETS = [
  { id: 'any', label: 'Any' },
  { id: 'free', label: 'Free' },
  { id: 'under500', label: '< ₹500' },
];
const CORRIDORS = [
  { id: 'any', label: 'All NCR' },
  { id: 'south', label: 'South / HKV' },
  { id: 'yellow', label: 'Yellow Line' },
  { id: 'central_blue', label: 'Central / Blue' },
];

/**
 * Phase 52: "Fix My Delhi Weekend" Perforated Ticket Roulette (/roulette).
 * Pure single-player utility (needs 0 social users): 3 analog switch rows + mechanical spin deals
 * up to 3 perforated paper cinema/gig stubs with Delhi Metro line badges & WhatsApp share.
 */
const Roulette = () => {
  const ctx = useEventsShell();
  const navigate = useNavigate();
  const signedIn = useSelector((s) => s.auth.isAuthenticated);
  const [win, setWin] = useState('weekend');
  const [budget, setBudget] = useState('any');
  const [corridor, setCorridor] = useState('any');
  const [spin, setSpin] = useState(1);
  const [spinning, setSpinning] = useState(false);

  const query = useEvents(win);
  const fallbackUpcoming = useEvents('upcoming');
  const sourceEvents = useMemo(() => {
    const list = query.data?.length ? query.data : fallbackUpcoming.data || [];
    return list.map((e) => ({ ...e, id: String(e._id) }));
  }, [query.data, fallbackUpcoming.data]);

  const { tickets, poolCount } = useMemo(
    () => dealWeekendTickets(sourceEvents, { budget, corridor, spin, limit: 3 }),
    [sourceEvents, budget, corridor, spin],
  );

  // Send these to the group chat: everyone taps one, nobody signs up (Phase 55).
  const [asking, setAsking] = useState(false);
  const votable = tickets.filter((t) => new Date(t.startsAt).getTime() > Date.now());
  const askGroup = async () => {
    setAsking(true);
    try {
      const { code } = await playApi.startVote(votable.map((t) => t.id));
      track(EVENTS.VOTE_STARTED);
      navigate(`/v/${code}`);
    } catch (err) {
      toast.error(errorText(err));
      setAsking(false);
    }
  };

  const pullLever = () => {
    setSpinning(true);
    playTick();
    window.setTimeout(() => playTick(), 90);
    window.setTimeout(() => {
      playTick();
      setSpin((s) => s + 1);
      setSpinning(false);
    }, 200);
  };

  const shareStub = async (ev, metro) => {
    const url = `${window.location.origin}/e/${encodeURIComponent(ev.id)}`;
    const when = whenLabel(ev.startsAt, ctx.now);
    const text = `🎟️ ${ev.title} (${when} · ${ev.venueName || ev.area}${metro ? ` · ${metro.label}` : ''})`;
    const how = await shareLink({ title: ev.title, text, url });
    if (how === 'copied') toast.success('Ticket link copied for WhatsApp!');
  };

  return (
    <div className="panel-page rl-page">
      <header className="rl-head">
        <p className="rl-kicker">
          <Ticket size={13} aria-hidden="true" /> DELHI PLAN DISPENSER
        </p>
        <h1>fix my weekend</h1>
        <p className="rl-sub">
          Flip three switches, pull the lever — get 3 non-boring Delhi plans with Metro stops.
        </p>
      </header>

      <section className="rl-machine" aria-label="Ticket dispenser controls">
        <div className="rl-switch-row">
          <span className="rl-switch-label">WHEN</span>
          <div className="rl-switches">
            {WINDOWS.map((w) => (
              <button
                key={w.id}
                type="button"
                aria-pressed={win === w.id}
                className={`rl-sw${win === w.id ? ' is-on' : ''}`}
                onClick={() => {
                  playTick();
                  setWin(w.id);
                }}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rl-switch-row">
          <span className="rl-switch-label">DAMAGE</span>
          <div className="rl-switches">
            {BUDGETS.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={budget === b.id}
                className={`rl-sw${budget === b.id ? ' is-on' : ''}`}
                onClick={() => {
                  playTick();
                  setBudget(b.id);
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rl-switch-row">
          <span className="rl-switch-label">METRO</span>
          <div className="rl-switches is-wrap">
            {CORRIDORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={corridor === c.id}
                className={`rl-sw${corridor === c.id ? ' is-on' : ''}`}
                onClick={() => {
                  playTick();
                  setCorridor(c.id);
                }}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className={`rl-lever${spinning ? ' is-spinning' : ''}`}
          onClick={pullLever}
        >
          <Dices size={18} aria-hidden="true" />
          <span>{spinning ? 'DEALING STUBS…' : `SPIN 3 TICKETS (${poolCount} in machine)`}</span>
        </button>
      </section>

      {!query.isPending && !query.data?.length && sourceEvents.length > 0 && (
        <p className="rl-empty">Nothing on then yet, so here’s what’s coming up.</p>
      )}
      {query.isPending ? (
        <p className="rl-empty">Warming up the ticket machine…</p>
      ) : tickets.length === 0 ? (
        <div className="rl-empty">
          <p>No plans match that exact combo right now.</p>
          <button
            type="button"
            className="btn-secondary btn-sm mt-2"
            onClick={() => {
              setBudget('any');
              setCorridor('any');
              setWin('week');
            }}
          >
            Widen to all NCR this week
          </button>
        </div>
      ) : (
        <>
          {votable.length > 1 && (
            <button type="button" className="rl-group" disabled={asking} onClick={askGroup}>
              <Users size={18} aria-hidden="true" />
              <span>
                <strong>Let the group decide</strong>
                Send these {votable.length} to your chat and everyone taps one
              </span>
            </button>
          )}
          <ol className="rl-tickets" aria-label="Dealt weekend plan tickets">
            {tickets.map((ev, idx) => {
              const metro = metroForEvent(ev);
              const price =
                priceLabel(ev.price?.kind, ev.price?.amountInr, ev.price?.note) || 'Check post';
              return (
                <li key={ev.id} className="rl-ticket">
                  <div className="rl-ticket-top">
                    <span className="rl-serial">
                      STUB #{String(idx + 1).padStart(2, '0')} · {ev.type?.emoji || '✨'}{' '}
                      {ev.type?.name || 'Plan'}
                    </span>
                    <span className="rl-price-stamp">{price}</span>
                  </div>

                  <Link
                    to={{ pathname: `/e/${encodeURIComponent(ev.id)}`, search: ctx.search }}
                    className="rl-ticket-title"
                  >
                    {ev.title}
                  </Link>

                  <div className="rl-ticket-meta">
                    <span>{whenLabel(ev.startsAt, ctx.now)}</span>
                    <span>·</span>
                    <span>{ev.venueName || ev.area}</span>
                  </div>

                  <div className="rl-metro-row">
                    {metro ? (
                      <span className="rl-metro-badge" style={{ '--m-color': metro.color }}>
                        <i />
                        {metro.label} · {ev.area}
                      </span>
                    ) : (
                      <span className="rl-metro-badge" style={{ '--m-color': '#8a8f9c' }}>
                        <i />
                        {ev.area}
                      </span>
                    )}
                  </div>

                  <div className="rl-perf" aria-hidden="true" />

                  <div className="rl-ticket-bottom">
                    <SoloLobbyBox
                      key={ev.id}
                      event={ev}
                      signedIn={signedIn}
                      onSignIn={ctx.signIn}
                      search={ctx.search}
                      compact
                    />
                    <div className="rl-stub-actions">
                      <button
                        type="button"
                        className="rl-stub-btn"
                        onClick={() => ctx.flyToEvent(ev)}
                      >
                        <MapPin size={13} /> Map
                      </button>
                      <button
                        type="button"
                        className="rl-stub-btn is-share"
                        onClick={() => shareStub(ev, metro)}
                      >
                        <Share2 size={13} /> Send stub
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
};

export default Roulette;
