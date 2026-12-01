// Venue picker value → API fields (spec §13; Phase 14, 15).
// value: { venueId?, place: { name, address, area, areaKey?, lng?, lat?, source } } or null.
//   venueId           a place from our list
//   place             typed in: name, full address and area, always, as text
//   + areaKey         optionally one of our areas too (the event then sits near its centre)
//   + lng, lat        optionally an exact spot (a Google Maps link or a pin)
// With neither extra the event has no map position until an admin sets one before approving.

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
  const p = value?.place;
  // A listed place keeps its own point; the typed address still goes with it.
  if (value?.venueId)
    return {
      venueId: value.venueId,
      ...(p
        ? {
            place: {
              name: (p.name || '').trim(),
              address: (p.address || '').trim(),
              area: (p.area || '').trim(),
            },
          }
        : {}),
    };
  if (!p) return {};
  const exact = Number.isFinite(p.lng) && Number.isFinite(p.lat);
  return {
    place: {
      name: p.name.trim(),
      address: (p.address || '').trim(),
      area: (p.area || '').trim(),
      ...(p.areaKey ? { areaKey: p.areaKey } : {}),
      ...(exact ? { lng: p.lng, lat: p.lat } : {}),
      source: SOURCES.includes(p.source) ? p.source : exact ? 'pin' : 'manual',
    },
  };
};

const hasPoint = (p) => Number.isFinite(p?.lng) && Number.isFinite(p?.lat);

/**
 * Is the picked venue complete enough to send? A typed-in one needs its name, address and area.
 * `admin`: a listed place or a set spot is enough; the address is only the fallback without a spot.
 */
export const venueReady = (value, { admin = false } = {}) => {
  if (value?.venueId) return admin || (value.place?.address || '').trim().length >= 3;
  const p = value?.place;
  if (!p || (p.name || '').trim().length < 2) return false;
  if (admin) return hasPoint(p) || (p.address || '').trim().length >= 3;
  return Boolean((p.address || '').trim().length >= 3 && (p.area || '').trim().length >= 2);
};

/** Why it isn't ready yet, for the form's message. */
export const venueProblem = (value, { admin = false } = {}) => {
  if (!value?.place && !value?.venueId) return 'Add the venue’s name, full address and area.';
  const p = value.place || {};
  if (value.venueId)
    return admin || (p.address || '').trim().length >= 3 ? '' : 'Add the venue’s full address.';
  if ((p.name || '').trim().length < 2) return 'Add the venue’s name.';
  if (admin) {
    return hasPoint(p) || (p.address || '').trim().length >= 3
      ? ''
      : 'Set the spot (a Google Maps link or a pin), or add the venue’s full address.';
  }
  if ((p.address || '').trim().length < 3) return 'Add the venue’s full address.';
  if ((p.area || '').trim().length < 2) return 'Add the area the venue is in.';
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
