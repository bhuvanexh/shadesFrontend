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
