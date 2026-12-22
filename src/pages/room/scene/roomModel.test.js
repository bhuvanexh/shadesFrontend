import { describe, expect, it } from 'vitest';
import {
  RING,
  ROOM_LIMITS,
  SECTION_SPOT,
  SPOTS,
  behind,
  cameraFor,
  cameraTransform,
  clampInside,
  isInside,
  nearestYaw,
  perspectiveFor,
  ringOf,
  spineCount,
  spines,
  stock,
  swipeDir,
  ticketDate,
  turn,
  upcomingPlans,
  wallPoint,
} from './roomModel';

const phone = { w: 390, h: 662 };
const desktop = { w: 1440, h: 728 };

describe('turning around the room', () => {
  it('turns right and left through the four walls, wrapping', () => {
    expect(RING).toEqual(['room', 'posters', 'corner', 'shelf']);
    expect(turn('room', 1)).toBe('posters');
    expect(turn('shelf', 1)).toBe('room');
    expect(turn('room', -1)).toBe('shelf');
    // From a close-up, a turn goes from the wall you're facing.
    expect(turn('desk', 1)).toBe('posters');
    expect(turn('door', -1)).toBe('posters');
    expect(ringOf('board')).toBe('room');
    expect(ringOf('music')).toBe('corner');
  });
  it('takes the short way round', () => {
    expect(nearestYaw(0, 270)).toBe(-90);
    expect(nearestYaw(270, 0)).toBe(360);
    expect(nearestYaw(-90, 180)).toBe(-180);
    expect(nearestYaw(90, 90)).toBe(90);
  });
  it('hides the wall behind the camera', () => {
    expect(behind('n')).toBe('s');
    expect(behind('e')).toBe('w');
  });
  it('maps sections to their objects', () => {
    expect(SECTION_SPOT).toEqual({ plans: 'board', people: 'phone', settings: 'door' });
    Object.values(SECTION_SPOT).forEach((id) => expect(SPOTS[id]).toBeTruthy());
  });
});

describe('swipes', () => {
  it('needs enough sideways travel, more sideways than vertical', () => {
    expect(swipeDir(-120, 10, 200)).toBe(1);
    expect(swipeDir(120, -10, 200)).toBe(-1);
    expect(swipeDir(-20, 0, 100)).toBe(0);
    expect(swipeDir(-60, 80, 100)).toBe(0);
    // A slow short drag is a look, not a turn.
    expect(swipeDir(-50, 0, 900)).toBe(0);
    expect(swipeDir(-140, 0, 900)).toBe(1);
  });
});

describe('the camera', () => {
  it('puts wall points where the walls are', () => {
    expect(wallPoint('n', 600, 600)).toEqual([0, 0, -700]);
    expect(wallPoint('e', 700, 600)).toEqual([600, 0, 0]);
    expect(wallPoint('s', 0, 0)).toEqual([600, -600, 700]);
    expect(wallPoint('w', 0, 1200)).toEqual([-600, 600, 700]);
  });
  it('uses a wide lens on phones and a natural one on desktop', () => {
    expect(perspectiveFor(phone)).toBe(429);
    expect(perspectiveFor(desktop)).toBe(692);
  });
  it('always stands inside the room, for every spot and screen', () => {
    for (const view of [phone, desktop, { w: 320, h: 480 }, { w: 2560, h: 1300 }])
      for (const id of Object.keys(SPOTS)) expect(isInside(cameraFor(id, view).pos)).toBe(true);
    expect(clampInside([5000, 3, -5000])).toEqual([520, 3, -620]);
  });
  it('a turn moves in a straight line between two inside points, so it never leaves the room', () => {
    for (let i = 0; i < RING.length; i++) {
      const a = cameraFor(RING[i], phone).pos;
      const b = cameraFor(RING[(i + 1) % RING.length], phone).pos;
      for (let t = 0; t <= 1; t += 0.1)
        expect(isInside(a.map((v, k) => v + (b[k] - v) * t))).toBe(true);
    }
  });
  it('frames a spot: faces its wall and fits it on a phone', () => {
    const cam = cameraFor('room', phone);
    expect(cam.yaw).toBe(0);
    // Facing north from inside: the whole 1200 px wall fits the phone's width from where it stands.
    const d = cam.pos[2] - -700;
    expect((1200 * cam.P) / d).toBeLessThanOrEqual(phone.w + 1);
    expect(cameraFor('shelf', phone).yaw).toBe(270);
    // A close-up stands nearer its wall than the whole-wall view.
    expect(cameraFor('desk', phone).pos[2]).toBeLessThan(cam.pos[2]);
  });
  it('writes one transform', () => {
    const t = cameraTransform({ P: 400, yaw: 90, pitch: 3, pos: [-300, 0, 10] }, 10);
    expect(t).toBe(
      'translateZ(400px) rotateX(-3deg) rotateY(100deg) translate3d(300px, 0px, -10px)',
    );
  });
});

const entry = (title, rank, thumb = true) => ({
  rank,
  item: {
    id: `${title}-id`,
    title,
    subtitle: '',
    thumbUrl: thumb ? `https://x/${title}.jpg` : null,
  },
});
const profile = (lists) => ({
  canViewFull: true,
  shades: Object.entries(lists).map(([shade, l]) => ({ shade, lists: l })),
});

describe('what is in the room', () => {
  it('fills the shelf, the posters and the music corner, and counts the rest', () => {
    const books = Array.from({ length: 18 }, (_, i) => entry(`b${i}`, i + 1));
    const room = stock(
      profile({
        books: { books, authors: [entry('Ruskin Bond', 1, false)] },
        film: { films: [entry('Her', 1)], directors: [] },
        music: { albums: [entry('Album', 1)], songs: [entry('Song', 2)], artists: [] },
      }),
      null,
    );
    expect(room.books).toHaveLength(ROOM_LIMITS.books);
    expect(room.more.books).toBe(3);
    expect(room.authors.map((a) => a.title)).toEqual(['Ruskin Bond']);
    expect(room.films.map((f) => f.shade)).toEqual(['film']);
    // The #1 song goes on the turntable even when an album ranks higher.
    expect(room.nowPlaying.title).toBe('Song');
    expect(room.records.map((r) => r.title)).toEqual(['Album']);
    expect(room.empty).toEqual({ books: false, film: false, music: false });
  });
  it('knows an empty room', () => {
    const room = stock({ canViewFull: true, shades: [] }, null);
    expect(room.empty).toEqual({ books: true, film: true, music: true });
    expect(room.nowPlaying).toBeNull();
    expect(room.plans.tickets).toEqual([]);
  });
  it('pins upcoming plans, soonest first, and keeps private plans private', () => {
    const now = Date.parse('2026-12-21T06:00:00Z');
    const plans = {
      visible: true,
      items: [
        { _id: 'a', title: 'Later', startsAt: '2026-12-28T12:00:00Z' },
        { _id: 'old', title: 'Past', startsAt: '2026-12-01T12:00:00Z' },
      ],
      interested: [
        { _id: 'b', title: 'Sooner', startsAt: '2026-12-22T12:00:00Z' },
        { _id: 'a', title: 'Later', startsAt: '2026-12-28T12:00:00Z' },
      ],
    };
    expect(upcomingPlans(plans, now).map((e) => e._id)).toEqual(['b', 'a']);
    expect(stock({ canViewFull: true, shades: [] }, plans, now).plans.next.title).toBe('Sooner');
    expect(stock({ canViewFull: true, shades: [] }, { visible: false }, now).plans.hidden).toBe(
      true,
    );
  });
  it('dates tickets in IST', () => {
    // 20:00 UTC on the 21st is already the 22nd in India.
    expect(ticketDate('2026-12-21T20:00:00Z')).toBe('Tue, 22 Dec');
  });
});

describe('shelf spines', () => {
  it('fill the free width, stable per row', () => {
    expect(spineCount(500)).toBe(20);
    expect(spineCount(-10)).toBe(0);
    expect(spines(3, 1)).toEqual(spines(3, 1));
    expect(spines(3, 1)).toHaveLength(3);
  });
});
