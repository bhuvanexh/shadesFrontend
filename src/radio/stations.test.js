import { describe, expect, it } from 'vitest';
import { RADIO_STATIONS, playlistForStation } from './stations';

describe('Phase 51 Delhi Night Radio stations', () => {
  it('returns curated tracks with Delhi coordinates for 98.3 and 102.4', () => {
    expect(RADIO_STATIONS.map((s) => s.freq)).toEqual(['98.3', '102.4', '106.8']);
    const indie = playlistForStation('98.3');
    expect(indie.length).toBeGreaterThanOrEqual(5);
    expect(indie[0].pos).toHaveLength(2);
  });

  it('pads 106.8 with Pirate Crate tracks when 0 live rooms exist, and puts live rooms first when available', () => {
    const zeroUsers = playlistForStation('106.8', { authed: false, roomBroadcasts: 0, tracks: [] });
    expect(zeroUsers.length).toBeGreaterThanOrEqual(5);
    expect(zeroUsers.every((t) => t.isLiveRoom === false)).toBe(true);

    const withOneUser = playlistForStation('106.8', {
      authed: true,
      roomBroadcasts: 1,
      tracks: [
        {
          id: 'room:kabir:1',
          title: 'Weird Fishes',
          subtitle: 'Radiohead',
          username: 'kabir',
          locality: 'Saket',
          pos: [77.21, 28.52],
        },
      ],
    });
    expect(withOneUser[0]).toMatchObject({
      title: 'Weird Fishes',
      username: 'kabir',
      isLiveRoom: true,
    });
    expect(withOneUser.length).toBeGreaterThan(1);
  });
});
