import { Link } from 'react-router-dom';
import Avatar from '../../components/data-display/Avatar';
import { SHADE_ORDER } from '../../map/people/config';
import { canOpenProfiles, claimTarget } from './claim';

const SHADE_LABEL = { music: 'Music', film: 'Film', books: 'Books' };

/**
 * Tapping a dot (spec §7.2): avatar, username, pronouns, locality, top item per shade, then
 * either "View profile" or the gate prompt for viewers who can't open full profiles yet.
 * Shared-item counts in the gate arrive with matching in Phase 5.
 */
const PersonPreview = ({ person, user, search }) => {
  if (!person) {
    return <p className="text-sm text-slate-500">This dot isn’t on the map any more.</p>;
  }
  const isSelf = user?._id === person.id;
  const open = isSelf || canOpenProfiles(user);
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
          <p>
            Fill any shade to see @{person.username}’s full profile and who you share taste with.
          </p>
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
