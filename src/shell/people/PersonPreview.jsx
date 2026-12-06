import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronRight, ShieldAlert } from 'lucide-react';
import track, { EVENTS } from '../../analytics/track';
import Avatar from '../../components/data-display/Avatar';
import { Reason } from '../../components/profile/MatchBlock';
import { SHADE_ORDER } from '../../map/people/config';
import Cover from '../../components/shades/Cover';
import { previewShelf } from '../../components/shades/coverShape';
import { flatTops } from '../../map/people/list';
import { useMatch } from '../../api/match';
import { usePersonTops } from '../../api/people';
import { usePublicProfile } from '../../api/users';
import { useUserPlans } from '../../api/groups';
import { planTeaser } from '../../events/profilePlans';
import { canOpenProfiles, claimTarget } from './claim';
import VOICE from '../../theme/voice';

const SHADE_LABEL = { music: 'Music', film: 'Film', books: 'Books' };
// Most tiles in a shade's strip: five fit beside the label at phone width (390 px).
const SHELF_MAX = 5;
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
 * One quiet line — "2 going · 5 been to" — that opens the profile on its Events tab. Only for
 * signed-in viewers who may open profiles; nothing renders while loading, when the person keeps
 * their events private, or when there's nothing to say, so the sheet never jumps for no reason.
 */
const PlansTeaser = ({ username, search }) => {
  const { data } = useUserPlans(username);
  const text = planTeaser(data);
  if (!text) return null;
  return (
    <Link
      className="person-preview-plans"
      to={{ pathname: `/u/${username}`, search }}
      state={{ tab: 'events' }}
      aria-label={`@${username}'s events: ${text}`}
    >
      <CalendarDays size={15} aria-hidden="true" />
      <span>{text}</span>
      <ChevronRight size={15} aria-hidden="true" />
    </Link>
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
 * "don't trust strangers on the internet" (owner, Phase 11): a static reminder, not a judgement of
 * this particular person, shown on every preview regardless of the gate state. It also fills the
 * empty space a short preview otherwise leaves in the sheet.
 */
const SafetyNote = () => (
  <div className="person-preview-safety">
    <ShieldAlert className="person-preview-safety-icon" aria-hidden="true" />
    <div>
      <p className="person-preview-safety-title">Trust, trust who ??</p>
      <p className="person-preview-safety-body">
        don’t forget what ur parents told u about trusting strangers on internet…
      </p>
    </div>
  </div>
);

/**
 * Tapping a dot (spec §7.2): avatar, username, pronouns, locality, top picks per shade, then
 * the match line and "View profile", or the gate prompt for viewers who can't open full profiles.
 */
const PersonPreview = ({ person, user, search }) => {
  const isSelf = Boolean(person) && user?._id === person.id;
  const open = isSelf || canOpenProfiles(user);
  const tops = usePersonTops(person);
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
          <p className="ph-kicker">
            <span className="ph-kana">{VOICE.preview.kana}</span>
            <span>{VOICE.preview.kicker}</span>
          </p>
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
        {SHADE_ORDER.filter((s) => person.shades.includes(s)).map((s) => {
          // One line per shade, every top pick comma-joined (fewer picks or still loading: fall
          // back to the single #1 item that came with the dot). CSS truncates with an ellipsis.
          const list = flatTops(tops[s], s);
          const text = list.length
            ? list.map((e) => e.title).join(', ')
            : person.tops[s]?.title || '—';
          // Real covers only, and only when at least two of the picks have one (previewShelf):
          // no made-up tiles in a strip that would otherwise be mostly stand-ins.
          const { tiles, more } = previewShelf(list, { max: SHELF_MAX });
          return (
            <li key={s} className={`shade-accent--${s}`}>
              <span className="person-preview-shade">{SHADE_LABEL[s]}</span>
              <span className="person-preview-body">
                <span className="person-preview-item" title={text}>
                  {text}
                </span>
                {tiles.length > 0 && (
                  <span className="person-preview-covers">
                    {tiles.map((e) => (
                      <Cover
                        key={`${e.kind}:${e.title}`}
                        url={e.cover}
                        kind={e.kind}
                        size={40}
                        slot={false}
                      />
                    ))}
                    {more > 0 && (
                      <span className="person-preview-more" aria-hidden="true">
                        +{more}
                      </span>
                    )}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {open && user && <PlansTeaser username={person.username} search={search} />}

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

      {/* A reminder about strangers doesn't belong on your own preview. */}
      {!isSelf && <SafetyNote />}
    </div>
  );
};

export default PersonPreview;
