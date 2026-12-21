import roomSvg from './room.svg?raw';

// Split our trusted source art once, when this lazy page loads. Covers retain the same coordinates.
const source = new DOMParser().parseFromString(roomSvg, 'image/svg+xml').documentElement;
const defs = source.querySelector('defs').outerHTML;
const foreground = new Set(['bed', 'decor']);
const furniture = new Set([
  'bookshelf',
  'posters',
  'corkboard',
  'desk',
  'music',
  'door',
  'lamp-glow',
]);
const groups = [[], [], []];
for (const node of source.children) {
  if (['defs', 'title', 'desc'].includes(node.tagName)) continue;
  groups[foreground.has(node.id) ? 2 : furniture.has(node.id) ? 1 : 0].push(node.outerHTML);
}
export const roomPlanes = groups.map((nodes, i) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2400 1350">${defs}${nodes.join('')}</svg>`;
  // Unique gradient ids avoid cross-SVG references; object ids remain available to lighting CSS.
  return svg
    .replace(/id="(window-night-sky|window-day-sky|light-pool|window-pool)"/g, `id="$1-${i}"`)
    .replace(/url\(#(window-night-sky|window-day-sky|light-pool|window-pool)\)/g, `url(#$1-${i})`);
});
