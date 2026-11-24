/** Trigger text: "All types", "🎸 Music", or "🎸 Music + 2". */
export const typesLabel = (chosen) => {
  if (!chosen.length) return 'All types';
  const first = `${chosen[0].emoji || ''} ${chosen[0].name}`.trim();
  return chosen.length === 1 ? first : `${first} + ${chosen.length - 1}`;
};
