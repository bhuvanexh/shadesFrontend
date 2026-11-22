import { describe, expect, it, vi } from 'vitest';
import { shadeRegistry } from './registry';
import {
  addEntry,
  createInterlinkedNotifier,
  entryKey,
  entryRef,
  fromSaved,
  moveEntry,
  removeEntry,
  toPayload,
  totalCount,
} from './listEditor';

const music = shadeRegistry.music;
const artist = (n) => ({
  kind: 'artist',
  provider: 'musicbrainz',
  providerId: `id-${n}`,
  title: `Artist ${n}`,
});
const text = (title) => ({ kind: 'book', provider: 'text', title, verified: false });

describe('entries', () => {
  it('keys catalogue items by provider id and text items by normalised text', () => {
    expect(entryKey(artist(1))).toBe('musicbrainz:id-1');
    expect(entryKey(text('Raag  Darbari!'))).toBe(entryKey(text('raag darbari')));
  });

  it('sends only ids for catalogue items and text for text items', () => {
    expect(entryRef({ ...artist(1), title: 'anything' })).toEqual({
      provider: 'musicbrainz',
      providerId: 'id-1',
    });
    expect(entryRef(text('Raag Darbari'))).toEqual({ text: 'Raag Darbari' });
  });
});

describe('list editing', () => {
  it('adds up to five, refuses duplicates, removes and reorders', () => {
    let list = [];
    for (let i = 1; i <= 5; i += 1) list = addEntry(list, artist(i)).list;
    expect(list).toHaveLength(5);
    expect(addEntry(list, artist(6))).toMatchObject({ added: false, reason: 'full' });
    expect(addEntry(removeEntry(list, 'musicbrainz:id-5'), artist(1))).toMatchObject({
      added: false,
      reason: 'duplicate',
    });
    const moved = moveEntry(list, 4, 0);
    expect(moved.map((e) => e.item.title)[0]).toBe('Artist 5');
    expect(moveEntry(list, 0, 9)).toBe(list);
  });

  it('round-trips a saved shade into a PUT payload in rank order', () => {
    const saved = {
      lists: {
        artists: [
          { rank: 2, item: artist(2) },
          { rank: 1, item: artist(1) },
        ],
        songs: [],
      },
    };
    const state = fromSaved(music, saved);
    expect(Object.keys(state)).toEqual(['artists', 'albums', 'songs']);
    expect(totalCount(state)).toBe(2);
    expect(toPayload(music, state)).toEqual({
      artists: [
        { provider: 'musicbrainz', providerId: 'id-1' },
        { provider: 'musicbrainz', providerId: 'id-2' },
      ],
      albums: [],
      songs: [],
    });
  });
});

describe('Interlinked toast', () => {
  it('shows once for a burst of quick adds, again after a pause', () => {
    let t = 0;
    const show = vi.fn();
    const notify = createInterlinkedNotifier(show, 1500, () => t);
    notify();
    t = 400;
    notify();
    t = 1200;
    notify();
    expect(show).toHaveBeenCalledTimes(1);
    t = 3000;
    notify();
    expect(show).toHaveBeenCalledTimes(2);
  });
});
