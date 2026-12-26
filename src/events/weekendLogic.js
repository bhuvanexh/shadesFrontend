// "Fix my weekend" (spec §7.1): which Metro line a plan is on, the price and place filters, and which
// three plans to show. Pure.

export const METRO_LINES = Object.freeze({
  yellow: { id: 'yellow', label: 'Yellow Line', color: '#ffcb05', corridor: 'yellow' },
  violet: { id: 'violet', label: 'Violet Line', color: '#9c52d9', corridor: 'central_blue' },
  blue: { id: 'blue', label: 'Blue Line', color: '#2e86ff', corridor: 'central_blue' },
  magenta: { id: 'magenta', label: 'Magenta Line', color: '#e63e8d', corridor: 'south' },
  pink: { id: 'pink', label: 'Pink Line', color: '#ff7db8', corridor: 'south' },
  red: { id: 'red', label: 'Red Line', color: '#e53935', corridor: 'central_blue' },
});

const RULES = [
  {
    line: 'yellow',
    rx: /\b(hauz khas|saket|malviya|green park|qutab|chhatarpur|iffco|sikanderpur|mg road|civil lines|vishwavidyalaya|north campus|gtb nagar|chandni chowk|ina|jor bagh|patel chowk)\b/i,
  },
  {
    line: 'violet',
    rx: /\b(lodhi|khan market|mandi house|ito|jangpura|lajpat|moolchand|kailash colony|nehru place|kalkaji|jasola|faridabad|habitat centre|sunder nursery)\b/i,
  },
  {
    line: 'magenta',
    rx: /\b(vasant vihar|munirka|iit|panchsheel|greater kailash|cr park|chirag delhi|jamia|okhla|botanical garden)\b/i,
  },
  {
    line: 'pink',
    rx: /\b(south ex(tension)?|sarojini|bhikaji|nizamuddin|ashram|punjabi bagh|netaji subhash)\b/i,
  },
  {
    line: 'blue',
    rx: /\b(connaught|cp|rajiv chowk|barakhamba|karol bagh|rajendra place|patel nagar|rajouri|tagore garden|dwarka|laxmi nagar|noida|yamuna bank|janakpuri|mayur vihar|anand vihar)\b/i,
  },
  {
    line: 'red',
    rx: /\b(shahdara|kashmere|tis hazari|rohini|pitampura|rithala|dilshad)\b/i,
  },
];

/** The Metro line for an event's area or venue, or null when we don't know it (never a guess). Pure. */
export const metroForEvent = (event = {}) => {
  const hay = `${event.area || ''} ${event.venueName || ''}`;
  const rule = RULES.find((r) => r.rx.test(hay));
  return rule ? METRO_LINES[rule.line] : null;
};

const SOUTH =
  /\b(hauz khas|saket|malviya|lodhi|kailash|vasant|lajpat|nehru place|green park|sunder nursery|habitat|qutab|chhatarpur|safdarjung|mehrauli|okhla|south ex|panchsheel|munirka|defence colony|shahpur jat|cr park|kalkaji)\b/i;

export const matchesBudget = (event, budget = 'any') => {
  if (budget === 'any') return true;
  const kind = event.price?.kind || event.priceKind || 'unknown';
  const amt = event.price?.amountInr ?? event.priceAmount ?? null;
  if (budget === 'free') return kind === 'free' || amt === 0;
  if (budget === 'under500')
    return kind === 'free' || (Number.isFinite(amt) && amt >= 0 && amt <= 500);
  return true;
};

export const matchesCorridor = (event, corridor = 'any') => {
  if (corridor === 'any') return true;
  if (corridor === 'south') return SOUTH.test(`${event.area || ''} ${event.venueName || ''}`);
  const line = metroForEvent(event)?.id;
  if (corridor === 'yellow') return line === 'yellow';
  if (corridor === 'central_blue') return ['blue', 'violet', 'red'].includes(line);
  return true;
};

/** A fixed shuffle (by id), so the same events always come in the same order. */
const shuffled = (items) => {
  const score = (item) => {
    let h = 2166136261;
    for (const ch of String(item.id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return h >>> 0;
  };
  return [...items].sort((a, b) => score(a) - score(b));
};

/**
 * Up to `limit` plans matching { budget, corridor } that aren't in `seen`, soonest first. Different
 * kinds of plan come before two of a kind, so the three are a real choice. `more`: is there anything
 * left after these? Pure.
 */
export const dealPlans = (
  events = [],
  { budget = 'any', corridor = 'any', seen = [] } = {},
  limit = 3,
) => {
  const left = shuffled(
    events.filter(
      (ev) =>
        matchesBudget(ev, budget) && matchesCorridor(ev, corridor) && !seen.includes(String(ev.id)),
    ),
  );
  const kindOf = (ev) => String(ev.type?._id || ev.type?.slug || ev.typeName || '');
  const kinds = new Set();
  const varied = left.filter((ev) => {
    const kind = kindOf(ev);
    if (kind && kinds.has(kind)) return false;
    kinds.add(kind);
    return true;
  });
  const plans = [...varied, ...left.filter((ev) => !varied.includes(ev))]
    .slice(0, limit)
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  return { plans, more: left.length > plans.length };
};
