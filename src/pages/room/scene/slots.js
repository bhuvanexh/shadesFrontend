// The room (Phase 45): where things go in room.svg (viewBox 2400 × 1350), from the art kit
// (design/phase-43/room-kit/slots.json on the design branch). x, y, w, h describe the unrotated
// rectangle; rotate is degrees clockwise around its centre.
export const ROOM_W = 2400;
export const ROOM_H = 1350;

export const SLOTS = Object.freeze([
  { id: 'book-1', kind: 'book', x: 155, y: 205, w: 60, h: 90, rotate: -2 },
  { id: 'book-2', kind: 'book', x: 227, y: 205, w: 60, h: 90, rotate: 1 },
  { id: 'book-3', kind: 'book', x: 299, y: 205, w: 60, h: 90, rotate: 0 },
  { id: 'book-4', kind: 'book', x: 371, y: 205, w: 60, h: 90, rotate: 2 },
  { id: 'book-5', kind: 'book', x: 443, y: 205, w: 60, h: 90, rotate: -1 },
  { id: 'book-6', kind: 'book', x: 515, y: 205, w: 60, h: 90, rotate: 0 },
  { id: 'plaque-book-1', kind: 'plaque', x: 295, y: 350, w: 150, h: 25, rotate: 0 },
  { id: 'book-7', kind: 'book', x: 155, y: 408, w: 60, h: 90, rotate: -2 },
  { id: 'book-8', kind: 'book', x: 227, y: 408, w: 60, h: 90, rotate: 1 },
  { id: 'book-9', kind: 'book', x: 299, y: 408, w: 60, h: 90, rotate: 0 },
  { id: 'book-10', kind: 'book', x: 371, y: 408, w: 60, h: 90, rotate: 2 },
  { id: 'book-11', kind: 'book', x: 443, y: 408, w: 60, h: 90, rotate: -1 },
  { id: 'book-12', kind: 'book', x: 515, y: 408, w: 60, h: 90, rotate: 0 },
  { id: 'plaque-book-2', kind: 'plaque', x: 295, y: 553, w: 150, h: 25, rotate: 0 },
  { id: 'book-13', kind: 'book', x: 155, y: 611, w: 60, h: 90, rotate: -2 },
  { id: 'book-14', kind: 'book', x: 227, y: 611, w: 60, h: 90, rotate: 1 },
  { id: 'book-15', kind: 'book', x: 299, y: 611, w: 60, h: 90, rotate: 0 },
  { id: 'book-16', kind: 'book', x: 371, y: 611, w: 60, h: 90, rotate: 2 },
  { id: 'book-17', kind: 'book', x: 443, y: 611, w: 60, h: 90, rotate: -1 },
  { id: 'book-18', kind: 'book', x: 515, y: 611, w: 60, h: 90, rotate: 0 },
  { id: 'plaque-book-3', kind: 'plaque', x: 295, y: 756, w: 150, h: 25, rotate: 0 },
  { id: 'poster-1', kind: 'poster', x: 660, y: 170, w: 72, h: 108, rotate: -3 },
  { id: 'poster-2', kind: 'poster', x: 755, y: 155, w: 72, h: 108, rotate: 2 },
  { id: 'poster-3', kind: 'poster', x: 850, y: 175, w: 72, h: 108, rotate: -2 },
  { id: 'poster-4', kind: 'poster', x: 660, y: 390, w: 72, h: 108, rotate: 2 },
  { id: 'poster-5', kind: 'poster', x: 755, y: 375, w: 72, h: 108, rotate: -1 },
  { id: 'poster-6', kind: 'poster', x: 850, y: 395, w: 72, h: 108, rotate: 3 },
  { id: 'plaque-film', kind: 'plaque', x: 690, y: 540, w: 185, h: 28, rotate: 0 },
  { id: 'ticket-1', kind: 'ticket', x: 1612, y: 230, w: 96, h: 128, rotate: -4 },
  { id: 'ticket-2', kind: 'ticket', x: 1733, y: 225, w: 96, h: 128, rotate: 3 },
  { id: 'ticket-3', kind: 'ticket', x: 1613, y: 382, w: 96, h: 128, rotate: 3 },
  { id: 'ticket-4', kind: 'ticket', x: 1734, y: 377, w: 96, h: 128, rotate: -3 },
  { id: 'screen', kind: 'screen', x: 1043, y: 622, w: 320, h: 200, rotate: 0 },
  { id: 'phone', kind: 'phone', x: 1450, y: 777, w: 45, h: 95, rotate: 13 },
  { id: 'now-playing', kind: 'record', x: 2165, y: 495, w: 105, h: 105, rotate: -2 },
  { id: 'album-1', kind: 'album', x: 1907, y: 235, w: 75, h: 75, rotate: -2 },
  { id: 'album-2', kind: 'album', x: 1997, y: 235, w: 75, h: 75, rotate: 1 },
  { id: 'album-3', kind: 'album', x: 2087, y: 235, w: 75, h: 75, rotate: -1 },
  { id: 'album-4', kind: 'album', x: 2177, y: 235, w: 75, h: 75, rotate: 2 },
  { id: 'plaque-music', kind: 'plaque', x: 1990, y: 355, w: 180, h: 28, rotate: 0 },
  { id: 'crate-front', kind: 'record', x: 1850, y: 1004, w: 125, h: 125, rotate: -2 },
]);

// The parts of the room you can walk up to (tap to zoom), in viewBox units.
export const ZONES = Object.freeze({
  door: { x: 2050, y: 90, w: 350, h: 950, label: 'the door' },
  shelf: { x: 110, y: 120, w: 530, h: 770, label: 'the bookshelf', shade: 'books' },
  posters: { x: 630, y: 130, w: 330, h: 470, label: 'the poster wall', shade: 'film' },
  desk: { x: 860, y: 560, w: 760, h: 360, label: 'the desk' },
  board: { x: 1560, y: 170, w: 340, h: 420, label: 'the corkboard' },
  music: { x: 1780, y: 170, w: 520, h: 1000, label: 'the music corner', shade: 'music' },
});
