import { kmTo } from './nearby';

// Several plans at one place (Phase 11): events within VENUE_METRES of each other share one sign
// ("Depot48 · 2 plans") instead of stacking on top of each other. Pure; unit-tested.

export const VENUE_METRES = 30;

const liveOrSoonest = (now) => (a, b) => {
  const live = (e) => new Date(e.startsAt) <= now && now < new Date(e.endsAt || e.startsAt);
  return Number(live(b)) - Number(live(a)) || new Date(a.startsAt) - new Date(b.startsAt);
};

/**
 * → [{ coords, events }], each group's events live first, then soonest. The group sits where its
 * first event is. Events without coordinates are dropped.
 */
export const groupByVenue = (events, { now = new Date(), metres = VENUE_METRES } = {}) => {
  const groups = [];
  const sorted = [...events]
    .filter((e) => Number.isFinite(e.location?.coordinates?.[0]))
    .sort(liveOrSoonest(now));
  for (const event of sorted) {
    const [lng, lat] = event.location.coordinates;
    const near = groups.find(
      (g) => kmTo({ lng: g.coords[0], lat: g.coords[1] }, [lng, lat]) * 1000 <= metres,
    );
    if (near) near.events.push(event);
    else groups.push({ coords: [lng, lat], events: [event] });
  }
  return groups;
};
