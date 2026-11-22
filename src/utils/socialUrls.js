// Build a clickable URL from a stored handle. Discord has no public profile
// URL (the handle is shown as plain text everywhere it appears).
export const buildSocialUrl = (platform, handle) => {
  if (!handle) return null;
  const h = String(handle).replace(/^@+/, '');
  switch (platform) {
    case 'instagram':
      return `https://instagram.com/${h}`;
    case 'twitter':
      return `https://twitter.com/${h}`;
    case 'snapchat':
      return `https://snapchat.com/add/${h}`;
    case 'github':
      return `https://github.com/${h}`;
    case 'linkedin':
      return `https://linkedin.com/in/${h}`;
    case 'discord':
      return null;
    case 'website':
      return h.startsWith('http') ? h : `https://${h}`;
    default:
      return null;
  }
};

// Domain hint shown next to each input — gives the user a live preview of
// where their handle resolves. `website` doesn't need one (the field IS the
// URL); discord doesn't have one either.
export const handleHintHost = {
  instagram: 'instagram.com/',
  twitter: 'twitter.com/',
  snapchat: 'snapchat.com/add/',
  github: 'github.com/',
  linkedin: 'linkedin.com/in/',
};

export const SOCIAL_PLATFORMS = [
  { id: 'instagram', label: 'Instagram', placeholder: 'yourhandle' },
  { id: 'twitter', label: 'Twitter / X', placeholder: 'yourhandle' },
  { id: 'discord', label: 'Discord', placeholder: 'username' },
  { id: 'linkedin', label: 'LinkedIn', placeholder: 'profile-slug' },
  { id: 'snapchat', label: 'Snapchat', placeholder: 'yourhandle' },
  { id: 'github', label: 'GitHub', placeholder: 'yourhandle' },
  { id: 'website', label: 'Website', placeholder: 'https://yourdomain.com' },
];
