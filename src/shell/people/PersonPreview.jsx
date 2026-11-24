import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import track, { EVENTS } from '../../analytics/track';
import Avatar from '../../components/data-display/Avatar';
import { Reason } from '../../components/profile/MatchBlock';
import { SHADE_ORDER } from '../../map/people/config';
import { useMatch } from '../../api/match';
import { usePublicProfile } from '../../api/users';
import { canOpenProfiles, claimTarget } from './claim';

const SHADE_LABEL = { music: 'Music', film: 'Film', books: 'Books' };
const KIND_WORD = {
  artist: 'artist',
  album: 'album',
  song: 'song',
  film: 'film',
  director: 'director',
  book: 'book',
  author: 'author',
};

/** "{percent}% match · {strongest reason}" for viewers who can see matches. */
const MatchLine = ({ personId }) => {
  const { data } = useMatch(personId);
  if (!data) return <p className="preview-match preview-match--loading" aria-busy="true" />;
  return (
    <p className="preview-match">
      <strong>{data.percent}% match</strong>
      {data.reasons[0] && (
        <>
          {' · '}
          <Reason text={data.reasons[0]} />
        </>
      )}
    </p>
  );
};

/**
 * Gate copy (DECISIONS, Phase 5): someone without a filled shade shares nothing yet, so instead of
 * a shared count we say what filling a shade unlocks, plus a rarity hint when their #1 item is
 * listed by only a few people in Delhi.
 */
const GateHint = ({ person }) => {
  const { data: profile } = usePublicProfile(person.username);
  const rare = Object.values(profile?.topItems || {}).find((item) => item?.fewCount);
  if (!rare) return null;
  return (
    <p className="preview-rare">
      Their #1 {KIND_WORD[rare.kind] || 'pick'}, <em className="match-em">{rare.title}</em>, is
      listed by only {rare.fewCount} {rare.fewCount === 1 ? 'person' : 'people'} in Delhi.
    </p>
  );
};

/**
 * Tapping a dot (spec §7.2): avatar, username, pronouns, locality, top item per shade, then
 * the match line and "View profile", or the gate prompt for viewers who can't open full profiles.
 */
const PersonPreview = ({ person, user, search }) => {
  const isSelf = Boolean(person) && user?._id === person.id;
  const open = isSelf || canOpenProfiles(user);
  useEffect(() => {
    if (person && !open) track(EVENTS.GATE_SHOWN, { reason: user ? 'shade' : 'account' });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per gated preview
  }, [open, person?.id]);
  if (!person) {
    return <p className="text-sm text-slate-500">This dot isn’t on the map any more.</p>;
  }
  const claim = claimTarget(user);

  return (
    <div className="person-preview space-y-5">
      <header className="flex items-center gap-3">
        <Avatar avatarId={person.avatarId} username={person.username} size="lg" />
        <div className="min-w-0">
          <h2 className="font-display text-2xl leading-tight truncate">
            @{person.username}
            {isSelf ? <span className="person-preview-you"> · you</span> : null}
          </h2>
          <p className="text-sm text-slate-500">
            {[person.pronouns, person.locality].filter(Boolean).join(' · ')}
          </p>
          {person.founding > 0 && (
            <p className="person-preview-founding">Founding dot #{person.founding}</p>
          )}
        </div>
      </header>

      {open && !isSelf && <MatchLine personId={person.id} />}

      <ul className="person-preview-tops">
        {SHADE_ORDER.filter((s) => person.shades.includes(s)).map((s) => (
          <li key={s}>
            <span className="person-preview-shade">{SHADE_LABEL[s]}</span>
            <span className="person-preview-item">{person.tops[s]?.title || '—'}</span>
          </li>
        ))}
      </ul>

      {open ? (
        <Link
          className="person-preview-cta"
          to={{ pathname: `/u/${person.username}`, search }}
          aria-label={`View @${person.username}'s profile`}
        >
          {isSelf ? 'Your profile' : 'View profile'}
        </Link>
      ) : (
        <div className="person-preview-gate">
          <GateHint person={person} />
          <p>Fill any shade to see what you and @{person.username} share.</p>
          <Link
            className="person-preview-cta"
            to={{ pathname: claim?.to || '/onboarding', search }}
          >
            {user ? 'Fill a shade' : 'Sign in to fill a shade'}
          </Link>
        </div>
      )}
    </div>
  );
};

export default PersonPreview;
