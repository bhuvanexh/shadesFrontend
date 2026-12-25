import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { errorText, playApi, useVote } from '../../api/play';
import { playTapeSlap } from '../../audio/player';
import track, { EVENTS } from '../../analytics/track';
import { priceLabel, whenLabel } from '../../events/format';
import PlayFrame from './PlayFrame';
import ShareRow from './ShareRow';
import { NICKNAME_MAX, rememberNickname, savedNickname } from './nickname';
import './vote.css';

/** A group choosing a plan (/v/:code). Everyone with the link taps one; no account. */
const Vote = () => {
  const { code } = useParams();
  const qc = useQueryClient();
  const { data: vote, isError, error } = useVote(code);
  const [name, setName] = useState(savedNickname);
  const [asking, setAsking] = useState(null); // the plan waiting for a name
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const cast = async (choice, who) => {
    setBusy(true);
    setProblem('');
    try {
      const next = await playApi.castVote(code, { name: who, choice });
      playTapeSlap();
      rememberNickname(who);
      setAsking(null);
      track(EVENTS.VOTE_CAST);
      qc.setQueryData(['vote', code], next);
    } catch (err) {
      setProblem(errorText(err));
      setAsking(choice);
    } finally {
      setBusy(false);
    }
  };
  const tap = (i) => {
    const who = vote.you?.name || savedNickname();
    if (who) cast(i, who);
    else setAsking(i);
  };

  if (isError || !vote)
    return (
      <PlayFrame label="Group vote">
        {isError ? (
          <div className="pl-wait">
            <h1 className="pl-title">{errorText(error, 'This vote is over')}</h1>
            <Link to="/roulette" className="pl-btn is-main">
              Find new plans
            </Link>
          </div>
        ) : (
          <p className="pl-wait" role="status">
            Loading…
          </p>
        )}
      </PlayFrame>
    );

  const leader = vote.options[vote.leader];
  const now = new Date();
  return (
    <PlayFrame label="Group vote" wide>
      <div>
        <h1 className="pl-title">
          {leader ? `Looks like ${leader.title}` : 'Where are we going?'}
        </h1>
        <p className="pl-sub" role="status">
          {vote.voters === 0 && 'Tap the one you want. No sign-up.'}
          {vote.voters > 0 &&
            `${vote.voters} ${vote.voters === 1 ? 'vote' : 'votes'} so far${leader ? '.' : ', and it’s a tie.'}`}
        </p>
      </div>
      <ul className="vt-list">
        {vote.options.map((o, i) => {
          const mine = vote.you?.choice === i;
          const shut = o.off || o.past;
          const price = priceLabel(o.price?.kind, o.price?.amountInr, o.price?.note);
          return (
            <li
              key={o.key}
              data-mine={mine || undefined}
              data-lead={vote.leader === i || undefined}
            >
              <button
                type="button"
                aria-pressed={mine}
                disabled={busy || shut}
                onClick={() => tap(i)}
              >
                <strong>{o.title}</strong>
                <span>
                  {whenLabel(o.startsAt, now)}, {o.venueName || o.area}
                  {price ? `, ${price}` : ''}
                </span>
                {shut && <em>{o.off ? 'Called off' : 'Already started'}</em>}
              </button>
              <div className="vt-foot">
                <p className="vt-names">{o.names.length ? o.names.join(', ') : 'No votes yet'}</p>
                <b aria-label={`${o.names.length} votes`}>{o.names.length}</b>
                {!o.off && <Link to={`/e/${encodeURIComponent(o.key)}`}>Details</Link>}
              </div>
            </li>
          );
        })}
      </ul>
      {asking !== null && (
        <form
          className="vt-name"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) cast(asking, name.trim());
          }}
        >
          <label className="pl-field">
            Your name, so the group knows it’s you
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={NICKNAME_MAX}
              autoComplete="given-name"
              enterKeyHint="done"
              required
            />
          </label>
          <button type="submit" className="pl-btn is-main" disabled={busy || !name.trim()}>
            Vote for {vote.options[asking].title}
          </button>
        </form>
      )}
      {problem && (
        <p className="pl-error" role="alert">
          {problem}
        </p>
      )}
      <ShareRow
        text={`Where are we going? Tap one, no sign-up:\n${vote.options
          .map((o) => `• ${o.title}`)
          .join('\n')}\n${window.location.origin}/v/${code}`}
        label="Send to the group"
      />
      <aside className="pl-next">
        <div>
          <h2>What’s on in Delhi</h2>
          <p>Gigs, screenings and open mics, on a live map.</p>
        </div>
        <Link to="/?mode=events" className="pl-btn">
          Open the map
        </Link>
      </aside>
    </PlayFrame>
  );
};

export default Vote;
