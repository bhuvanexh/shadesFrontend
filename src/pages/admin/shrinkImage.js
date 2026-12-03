// Screenshots for AI drafts (Phase 31): shrunk in the browser to at most 1280 px on the long side,
// as JPEG, before upload. Smaller uploads and fewer AI tokens; text on posters stays readable.

const MAX_SIDE = 1280;

/** File → { mimeType, base64, preview } */
export const shrinkImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      resolve({ mimeType: 'image/jpeg', base64: dataUrl.split(',')[1], preview: dataUrl });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`${file.name} isn't an image the browser can read`));
    };
    img.src = url;
  });
