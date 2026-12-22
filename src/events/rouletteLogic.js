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
    rx: /hauz khas|saket|malviya|green park|qutab|chhatarpur|vasant kunj|gurgaon|gurugram|cyber|iffco|sikanderpur|mg road|civil lines|vishwavidyalaya|north campus|gtb|chandni chowk|ina|jor bagh|patel chowk/i,
  },
  {
    line: 'violet',
    rx: /lodhi|khan market|mandi house|ito|jangpura|lajpat|moolchand|kailash|nehru place|kalkaji|cr park|okhla|jasola|faridabad|habitat|sunder nursery/i,
  },
  {
    line: 'magenta',
    rx: /vasant vihar|munirka|iit|panchsheel|greater kailash|chirag delhi|jamia|janakpuri|botanical/i,
  },
  {
    line: 'pink',
    rx: /south ex|sarojini|bhikaji|dilli haat|nizamuddin|ashram|mayur vihar|anand vihar|punjabi bagh|netaji subhash/i,
  },
  {
    line: 'blue',
    rx: /connaught|cp\b|rajiv chowk|barakhamba|janpath|karol bagh|rajendra|patel nagar|rajouri|tagore|dwarka|laxmi nagar|preet vihar|noida|yamuna/i,
  },
  {
    line: 'red',
    rx: /shahdara|kashmere|tis hazari|rohini|pitampura|rithala|dilshad/i,
  },
];

/** Map an event's area/venue/coordinates to a Delhi Metro line badge. Pure. */
export const metroForEvent = (event = {}) => {
  const hay = `${event.area || ''} ${event.venueName || ''} ${event.address || ''}`;
  for (const r of RULES) {
    if (r.rx.test(hay)) return METRO_LINES[r.line];
  }
  const [lng, lat] = event.location?.coordinates || [];
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    if (lat < 28.51 || lng < 77.12) return METRO_LINES.yellow; // Gurgaon / Chhatarpur corridor
    if (lng > 77.28) return METRO_LINES.blue; // Noida / East Delhi corridor
    if (lat < 28.57) return METRO_LINES.magenta; // South Delhi belt
  }
  return METRO_LINES.yellow;
};

export const matchesBudget = (event, budget = 'any') => {
  if (budget === 'any') return true;
  const kind = event.price?.kind || event.priceKind || 'unknown';
  const amt = event.price?.amountInr ?? event.priceAmount ?? null;
  if (budget === 'free') return kind === 'free' || amt === 0;
  if (budget === 'under500') return kind === 'free' || (Number.isFinite(amt) && amt >= 0 && amt <= 500);
  return true;
};

export const matchesCorridor = (event, corridor = 'any') => {
  if (corridor === 'any') return true;
  const line = metroForEvent(event);
  const hay = `${event.area || ''} ${event.venueName || ''}`.toLowerCase();
  if (corridor === 'south') {
    return (
      line.id === 'magenta' ||
      line.id === 'yellow' ||
      /hauz khas|saket|malviya|lodhi|greater kailash|vasant|lajpat|nehru place|green park|sunder|habitat/.test(
        hay,
      )
    );
  }
  if (corridor === 'yellow') return line.id === 'yellow';
  if (corridor === 'central_blue') return line.id === 'blue' || line.id === 'violet' || line.id === 'red';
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
