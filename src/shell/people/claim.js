// "Claim your dot" (spec §7.3): a dot appears once someone has a location AND a filled shade.
// Returns where the button should take this viewer, or null when they already have a dot.

export const claimTarget = (user) => {
  if (!user) return { to: '/login', label: 'Claim your dot' };
  const hasShade = (user.unlockedShades?.length || 0) > 0;
  if (!hasShade) return { to: '/onboarding', label: 'Fill a shade to light your dot' };
  if (!user.location?.h3Cell)
    return { to: '/me/settings', label: 'Add your area to light your dot' };
  return null;
};

/** Full profiles need an account with at least one filled shade (spec §7.2 gate). */
export const canOpenProfiles = (user) => Boolean(user) && (user.unlockedShades?.length || 0) > 0;

/**
 * "Light your dot" checklist (Phase 36) for a signed-in person: a shade, an area, then a first fist
 * bump (Google users) or saving the dot with Google (guests, who can't send bumps). → null for
 * visitors and once everything is done; otherwise { steps: [{ id, label, done }], next: { to,
 * search?, label } } where `next` is the first step not done.
 *   bumped — the person has sent a fist bump or has a connection
 */
export const dotChecklist = (user, { bumped = false } = {}) => {
  if (!user) return null;
  const guest = user.role === 'guest';
  const steps = [
    {
      id: 'shade',
      label: 'Shade',
      done: (user.unlockedShades?.length || 0) > 0,
      next: { to: '/onboarding', label: 'Fill a shade' },
    },
    {
      id: 'area',
      label: 'Area',
      done: Boolean(user.location?.h3Cell),
      next: { to: '/me/settings', label: 'Add your area' },
    },
    guest
      ? {
          id: 'google',
          label: 'Google',
          done: false,
          next: { to: '/me', label: 'Save with Google' },
        }
      : {
          id: 'bump',
          label: 'Fist bump',
          done: bumped,
          next: { to: '/', search: '?list=view', label: 'Bump someone' },
        },
  ];
  const pending = steps.find((s) => !s.done);
  if (!pending) return null;
  return { steps: steps.map(({ id, label, done }) => ({ id, label, done })), next: pending.next };
};
