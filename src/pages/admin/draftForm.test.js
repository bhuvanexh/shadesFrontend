import { describe, expect, it } from 'vitest';
import { draftToForm, draftVenue, fieldList, formToDraftFields, suggestionToVenue } from './draftForm';

const draft = {
  _id: 'd1',
  fields: {
    title: 'Chess Social',
    description: 'Chess and beers',
    type: { _id: 't1', name: 'Games' },
    group: 'g1',
    date: '2026-12-06',
    start: '15:00',
    end: null,
    recurrence: null,
    venueName: 'Flow Brew & Dine',
    address: '',
    area: 'Saket',
    price: { kind: 'paid', amountInr: 499, note: '' },
    sourceUrl: 'https://www.instagram.com/p/X/',
  },
  meta: {
    place: {
      source: 'library',
      confidence: 'high',
      venueId: 'v1',
      name: 'Flow Brew & Dine',
      area: 'Saket',
      address: 'Saket District Centre',
      lng: 77.2,
      lat: 28.5,
    },
  },
};

describe('draftToForm', () => {
  it('fills the editor, with a 2-hour end when none was read', () => {
    expect(draftToForm(draft)).toMatchObject({
      title: 'Chess Social',
      type: 't1',
      group: 'g1',
      date: '2026-12-06',
      start: '15:00',
      end: '17:00',
      repeat: false,
      priceKind: 'paid',
      amountInr: 499,
      status: 'published',
    });
  });
  it('leaves missing values empty and keeps repeats', () => {
    const f = draftToForm({
      fields: { start: '23:00', recurrence: { weekdays: [0], until: '2027-01-31' } },
    });
    expect(f).toMatchObject({ title: '', date: '', end: '01:00', repeat: true, weekdays: [0], until: '2027-01-31' });
    expect(draftToForm({ fields: {} }).end).toBe('');
  });
});

describe('venues', () => {
  it('starts with a confident match from our places', () => {
    expect(draftVenue(draft)).toEqual({
      venueId: 'v1',
      place: { name: 'Flow Brew & Dine', address: 'Saket District Centre', area: 'Saket' },
    });
  });
  it('otherwise starts with the typed name and no spot', () => {
    const osm = { ...draft, meta: { place: { source: 'osm', confidence: 'medium', lng: 77.1, lat: 28.6, area: 'Saket', areaKey: 'saket' } } };
    const v = draftVenue(osm);
    expect(v.place).toMatchObject({ name: 'Flow Brew & Dine', area: 'Saket', areaKey: 'saket', source: 'manual' });
    expect(v.place.lng).toBeUndefined();
    expect(draftVenue({ fields: {} })).toBeNull();
  });
  it('turns a suggestion into a spot in one tap', () => {
    const v = suggestionToVenue(
      { source: 'osm', lng: 77.1, lat: 28.6, area: 'Saket', address: 'Flow, Saket, Delhi' },
      draft.fields,
    );
    expect(v.place).toMatchObject({ name: 'Flow Brew & Dine', lng: 77.1, lat: 28.6, source: 'pin', address: 'Flow, Saket, Delhi' });
    expect(suggestionToVenue({ source: 'osm' }, {})).toBeNull();
    // an area centre is not an exact spot
    expect(suggestionToVenue({ source: 'area', lng: 77.2, lat: 28.5, area: 'Saket' }, {})).toBeNull();
    expect(suggestionToVenue(null)).toBeNull();
  });
});

describe('formToDraftFields', () => {
  it('saves the form back without publishing', () => {
    const form = { ...draftToForm(draft), start: '', repeat: true, weekdays: [3, 0] };
    const out = formToDraftFields(form, draftVenue(draft));
    expect(out).toMatchObject({
      title: 'Chess Social',
      type: 't1',
      start: null,
      end: null,
      recurrence: { weekdays: [0, 3], until: null },
      venueName: 'Flow Brew & Dine',
      area: 'Saket',
      price: { kind: 'paid', amountInr: 499, note: '' },
    });
  });
});

describe('fieldList', () => {
  it('names fields in plain words', () => {
    expect(fieldList(['date', 'start', 'venue'])).toBe('date, start time, venue');
  });
});
