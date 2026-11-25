import clsx from 'clsx';
import { SOCIALS } from '../../constants/profile';
import { socialLabel, socialUrl } from '../../utils/profileRules';

// Read-only list of someone's socials. The server only sends `socials` to the person themselves
// and to accepted connections (spec §18 rule 2), so this renders whatever it is given.
const display = (def, value) => {
  if (def.kind === 'handle') return def.key === 'discord' ? value : `@${value}`;
  return value.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
};

const SocialsList = ({ socials, className }) => {
  if (!socials) return null;
  const entries = SOCIALS.filter((def) => String(socials[def.key] || '').trim());
  if (!entries.length) return null;

  return (
    <ul className={clsx('flex flex-wrap items-center gap-2', className)}>
      {entries.map((def) => {
        const value = socials[def.key];
        const url = socialUrl(def.key, value);
        const body = (
          <span className="inline-flex items-center gap-1.5 text-xs">
            <span className="font-semibold">{socialLabel(def.key, value)}</span>
            <span className="truncate max-w-[160px]">{display(def, value)}</span>
          </span>
        );
        return (
          <li key={def.key} className="pill bg-cream-100 text-slate-600">
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-periwinkle-700"
              >
                {body}
              </a>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default SocialsList;
