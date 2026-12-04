// AI drafts (Phase 31) ↔ the event editor's form and venue picker. Pure.
//
// A draft's suggested place only becomes the event's spot when the admin taps "Use this spot",
// except a confident match with one of our own places, which starts selected. An area-centre
// suggestion is never a spot (Phase 35): it isn't exact, and there's no pin to move it.

const idOf = (v) => (v && typeof v === 'object' ? v._id || '' : v || '');

const plusTwoHours = (hhmm) => {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return '';
  return `${String((Number(m[1]) + 2) % 24).padStart(2, '0')}:${m[2]}`;
};

/** A draft → the EventEditor form. Missing values stay empty so the form asks for them. */
export const draftToForm = (draft) => {
  const f = draft?.fields || {};
  const weekdays = f.recurrence?.weekdays || [];
  return {
    title: f.title || '',
    type: idOf(f.type),
    description: f.description || '',
    date: f.date || '',
    start: f.start || '',
    end: f.end || plusTwoHours(f.start),
    repeat: weekdays.length > 0,
    weekdays,
    until: f.recurrence?.until || '',
    priceKind: f.price?.kind || 'unknown',
    amountInr: f.price?.amountInr ?? '',
    priceNote: f.price?.note || '',
    sourceUrl: f.sourceUrl || '',
    status: 'published',
    group: idOf(f.group),
  };
};

/** A suggestion → a venue picker value (the one tap). */
export const suggestionToVenue = (place, fields = {}) => {
  if (!place || place.source === 'area') return null;
  if (place.source === 'library' && place.venueId)
    return {
      venueId: place.venueId,
      place: { name: place.name, address: place.address || '', area: place.area || '' },
    };
  if (!Number.isFinite(place.lng) || !Number.isFinite(place.lat)) return null;
  return {
    place: {
      name: fields.venueName || place.name || '',
      address: fields.address || place.address || '',
      area: fields.area || place.area || '',
      ...(place.areaKey ? { areaKey: place.areaKey } : {}),
      lng: place.lng,
      lat: place.lat,
      source: 'pin',
    },
  };
};

/** The venue the editor starts with: a confident match with our places, else the typed name. */
export const draftVenue = (draft) => {
  const f = draft?.fields || {};
  const place = draft?.meta?.place;
  if (place?.source === 'library' && place.confidence === 'high')
    return suggestionToVenue(place, f);
  if (!f.venueName) return null;
  return {
    place: {
      name: f.venueName,
      address: f.address || '',
      area: f.area || place?.area || '',
      ...(place?.areaKey ? { areaKey: place.areaKey } : {}),
      source: 'manual',
    },
  };
};

/** The editor's form and venue → draft fields, for "Save draft" (nothing is published). */
export const formToDraftFields = (form, venue) => {
  const p = venue?.place || {};
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    type: form.type || null,
    group: form.group || null,
    date: form.date || null,
    start: form.start || null,
    end: form.start && form.end ? form.end : null,
    recurrence:
      form.repeat && form.weekdays.length
        ? { weekdays: [...form.weekdays].sort(), until: form.until || null }
        : null,
    venueName: (p.name || '').trim(),
    address: (p.address || '').trim(),
    area: (p.area || '').trim(),
    price: {
      kind: form.priceKind,
      amountInr: form.priceKind === 'paid' && form.amountInr !== '' ? Number(form.amountInr) : null,
      note: (form.priceNote || '').trim(),
    },
    sourceUrl: form.sourceUrl.trim(),
  };
};

const FIELD_LABELS = {
  title: 'name',
  date: 'date',
  start: 'start time',
  end: 'end time',
  venue: 'venue',
  type: 'type',
  price: 'price',
  address: 'address',
  area: 'area',
};
/** ['date', 'start'] → 'date, start time' */
export const fieldList = (keys = []) => keys.map((k) => FIELD_LABELS[k] || k).join(', ');

export const PLACE_SOURCE_LABELS = {
  library: 'one of our places',
  osm: 'OpenStreetMap',
  area: 'the centre of the area',
};
