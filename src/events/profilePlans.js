// Pure helpers for someone's events on their profile (Phase 11): the three lists the server sends
// (`items` going, `interested`, `past`) as titled sections, and the one-line count teaser shown on
// the dot preview.

export const PLAN_SECTIONS = [
  { key: 'items', title: 'Going', teaser: 'going', empty: 'Not going to anything yet.' },
  { key: 'interested', title: 'Interested', teaser: 'interested', empty: 'Nothing saved.' },
  { key: 'past', title: 'Been to', teaser: 'been to', empty: 'Nothing in the last 60 days.' },
];

/** The non-empty sections, in display order, each with its rows. */
export const filledSections = (data) =>
  PLAN_SECTIONS.map((s) => ({ ...s, rows: data?.[s.key] || [] })).filter((s) => s.rows.length);

/** "2 going · 1 interested · 5 been to", skipping zeros; '' when hidden or nothing to show. */
export const planTeaser = (data) => {
  if (!data?.visible) return '';
  return filledSections(data)
    .map((s) => `${s.rows.length} ${s.teaser}`)
    .join(' · ');
};

/** True when there's nothing at all to list. */
export const noPlans = (data) => filledSections(data).length === 0;
