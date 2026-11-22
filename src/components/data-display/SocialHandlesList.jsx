import { Instagram, Twitter, Github, Linkedin, Globe, Ghost, MessageSquare } from 'lucide-react';
import clsx from 'clsx';
import { buildSocialUrl } from '../../utils/socialUrls';

// Read-only row of platform icons. Used in ProfileBody once a connection is
// accepted (the backend strips socialHandles otherwise). Discord renders as
// plain text — there's no public profile URL to link to.
const ICONS = {
  instagram: Instagram,
  twitter: Twitter,
  github: Github,
  linkedin: Linkedin,
  website: Globe,
  snapchat: Ghost,
  discord: MessageSquare,
};

const ORDER = ['instagram', 'twitter', 'discord', 'linkedin', 'snapchat', 'github', 'website'];

const SocialHandlesList = ({ handles, className }) => {
  if (!handles) return null;
  const entries = ORDER.map((id) => [id, handles[id]]).filter(([, v]) => v && String(v).trim());

  if (!entries.length) return null;

  return (
    <ul className={clsx('flex flex-wrap items-center gap-2', className)}>
      {entries.map(([id, handle]) => {
        const Icon = ICONS[id] || Globe;
        const url = buildSocialUrl(id, handle);
        const label =
          id === 'website'
            ? handle.replace(/^https?:\/\//, '')
            : id === 'discord'
              ? `@${handle}`
              : handle;
        const body = (
          <span className="inline-flex items-center gap-1.5 text-xs">
            <Icon className="w-3.5 h-3.5" />
            <span className="truncate max-w-[120px]">{label}</span>
          </span>
        );
        return (
          <li key={id} className="pill bg-cream-100 text-slate-600">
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

export default SocialHandlesList;
