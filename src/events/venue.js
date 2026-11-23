// Venue picker value → API fields (spec §13): a saved venue id, or a place from search or a pin.
// value: { venueId?, place: { name, area, address, lng, lat, source, providerId } } or null.
export const venuePayload = (value) => {
  if (value?.venueId) return { venueId: value.venueId };
  const p = value?.place;
  if (!p) return {};
  return {
    place: {
      name: p.name.trim(),
      area: p.area.trim(),
      address: p.address || '',
      lng: p.lng,
      lat: p.lat,
      source: p.source === 'search' ? 'search' : 'pin',
      ...(p.providerId ? { providerId: p.providerId } : {}),
    },
  };
};

/** Is the picked venue complete enough to send? */
export const venueReady = (value) =>
  Boolean(value?.venueId || (value?.place?.name?.trim().length >= 2 && value.place.area?.trim()));
