// Faces on the People globe (Phase 38a): each person's avatar, cropped to a circle with a neon
// ring in their shade's colour, drawn by Mapbox as a symbol icon (GPU, no DOM per dot, spec §17).
// The 24 avatars are loaded once (the small 96 px WebPs, same origin) and turned into one image
// per ring colour: 'face-<avatarId>-<ring>'. Lighting changes don't touch them.
import { ACCENTS } from '../../theme/noir';
import { AVATAR_IDS, avatarSrc } from '../../constants/profile';

export const RINGS = {
  music: ACCENTS.people,
  film: ACCENTS.live,
  books: ACCENTS.events,
  self: ACCENTS.live,
};
export const FACE_PX = 96; // drawn size; shown at half (pixelRatio 2), 48 px at icon-size 1
export const faceImageId = (avatarId, ring) => `face-${avatarId}-${ring}`;

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** One ringed face: the avatar in a circle, a coloured ring, and a white outer ring for 'self'. */
const drawFace = (img, ring) => {
  const canvas = document.createElement('canvas');
  canvas.width = FACE_PX;
  canvas.height = FACE_PX;
  const ctx = canvas.getContext('2d');
  const c = FACE_PX / 2;
  const outer = c - 3;
  const ringWidth = ring === 'self' ? 9 : 7;
  // Ring
  ctx.beginPath();
  ctx.arc(c, c, outer, 0, Math.PI * 2);
  ctx.fillStyle = RINGS[ring];
  ctx.fill();
  if (ring === 'self') {
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
  // Face, clipped to the inner circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, outer - ringWidth, 0, Math.PI * 2);
  ctx.clip();
  const inner = (outer - ringWidth) * 2;
  ctx.drawImage(img, c - inner / 2, c - inner / 2, inner, inner);
  ctx.restore();
  return ctx.getImageData(0, 0, FACE_PX, FACE_PX);
};

/**
 * Load every avatar and add its ringed variants to the map. Safe to call more than once; images
 * already on the map are skipped. Resolves when done (failures just leave that face as a dot).
 */
export const addFaceImages = async (map) => {
  await Promise.all(
    AVATAR_IDS.map(async (id) => {
      const src = avatarSrc(id, 'sm');
      if (!src) return;
      let img;
      try {
        img = await loadImage(src);
      } catch {
        return;
      }
      for (const ring of Object.keys(RINGS)) {
        const key = faceImageId(id, ring);
        if (!map.getStyle || map.hasImage(key)) continue;
        try {
          map.addImage(key, drawFace(img, ring), { pixelRatio: 2 });
        } catch {
          /* the map was removed meanwhile */
        }
      }
    }),
  );
};
