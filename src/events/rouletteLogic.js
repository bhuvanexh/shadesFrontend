// Phase 52: Pure helpers for "Fix My Delhi Weekend" Roulette — maps Delhi NCR areas/venues to
// colour-coded Delhi Metro lines & corridors, filters by budget/corridor, and deals up to 3
// varied perforated ticket stubs.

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

const seededOrder = (items, spinSeed = 0) => {
  return [...items]
    .map((item, idx) => {
      const str = `${item._id || item.id || idx}:${spinSeed}`;
      let h = 2166136261;
      for (let i = 0; i < str.length; i += 1) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return { item, score: h >>> 0 };
    })
    .sort((a, b) => a.score - b.score)
    .map((x) => x.item);
};

/**
 * Deal up to `limit` varied perforated tickets matching { budget, corridor }.
 * Prefers distinct event types first so the 3 tickets feel like a real menu of choices. Pure.
 */
export const dealWeekendTickets = (
  events = [],
  { budget = 'any', corridor = 'any', spin = 0, limit = 3 } = {},
) => {
  const matching = events.filter(
    (ev) => matchesBudget(ev, budget) && matchesCorridor(ev, corridor),
  );
  const shuffled = seededOrder(matching, spin);
  const picked = [];
  const usedTypes = new Set();

  for (const ev of shuffled) {
    if (picked.length >= limit) break;
    const t = String(ev.type?._id || ev.type?.slug || ev.typeName || '');
    if (t && usedTypes.has(t)) continue;
    usedTypes.add(t);
    picked.push(ev);
  }
  for (const ev of shuffled) {
    if (picked.length >= limit) break;
    if (!picked.includes(ev)) picked.push(ev);
  }
  return {
    tickets: picked,
    poolCount: matching.length,
  };
};
