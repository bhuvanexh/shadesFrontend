// A group's logo (Phase 39), shrunk in the browser before upload: a centred square, 256 px, WebP
// (PNG where the browser can't make WebP), small enough for the server's 150 KB limit. The server
// checks the file again by its bytes; this only keeps uploads small.

const MAX_BYTES = 140 * 1024;
const SIZES = [256, 192, 128];

/** File → { image: dataUrl, preview: dataUrl } */
export const shrinkLogo = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      for (const size of SIZES) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        canvas.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, size, size);
        // toDataURL falls back to PNG when the browser can't encode WebP.
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        const bytes = ((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4;
        if (bytes <= MAX_BYTES) return resolve({ image: dataUrl, preview: dataUrl });
      }
      return reject(new Error('That image is too detailed to shrink. Try a simpler one.'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`${file.name} isn’t an image the browser can read`));
    };
    img.src = url;
  });
