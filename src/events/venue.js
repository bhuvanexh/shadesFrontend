// Venue picker value → API fields (spec §13; Phase 14).
// value: { venueId?, place: { name, address, areaKey, area, lng?, lat?, source } } or null.
//   venueId           a place from our list
//   place with lng    an exact spot (a Google Maps link or a pin)
//   place without     typed in: name, full address and one of our areas (placed approximately)

export const KIND_LABELS = {
  metro: 'Metro',
  railway: 'Railway station',
  mall: 'Mall',
  cinema: 'Cinema',
  theatre: 'Theatre',
  music: 'Music & clubs',
  bar: 'Bar',
  museum: 'Museum',
  gallery: 'Gallery',
  stadium: 'Stadium',
  fun: 'Fun',
  park: 'Park',
  landmark: 'Landmark',
  hub: 'Market & hub',
  venue: 'Venue',
  campus: 'Campus',
  cafe: 'Café',
  other: '',
};

const SOURCES = ['pin', 'link', 'manual'];

export const venuePayload = (value) => {
  if (value?.venueId) return { venueId: value.venueId };
  const p = value?.place;
  if (!p) return {};
  const exact = Number.isFinite(p.lng) && Number.isFinite(p.lat);
  return {
    place: {
      name: p.name.trim(),
      address: (p.address || '').trim(),
      ...(p.areaKey ? { areaKey: p.areaKey } : {}),
      ...(exact ? { lng: p.lng, lat: p.lat } : {}),
      source: SOURCES.includes(p.source) ? p.source : exact ? 'pin' : 'manual',
    },
  };
};

/** Is the picked venue complete enough to send? A typed-in one needs its address and area. */
export const venueReady = (value) => {
  if (value?.venueId) return true;
  const p = value?.place;
  if (!p || (p.name || '').trim().length < 2) return false;
  if (!(p.address || '').trim()) return false;
  return Boolean(p.areaKey || (Number.isFinite(p.lng) && Number.isFinite(p.lat)));
};

/** Why it isn't ready yet, for the form's message. */
export const venueProblem = (value) => {
  if (!value?.place && !value?.venueId) return 'Pick the venue from the list, or add it.';
  const p = value.place || {};
  if (value.venueId) return '';
  if ((p.name || '').trim().length < 2) return 'Add the venue’s name.';
  if (!(p.address || '').trim()) return 'Add the venue’s full address.';
  if (!p.areaKey && !Number.isFinite(p.lng)) return 'Pick the area the venue is in.';
  return '';
};

/** Directions: the exact spot, or the name and address when the point is only the area. */
export const directionsUrl = (event) => {
  if (!event) return null;
  const [lng, lat] = event.location?.coordinates || [event.lng, event.lat];
  if (event.approximate) {
    const query = [event.venueName, event.address, event.area].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
};
