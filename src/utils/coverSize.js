// The catalogue keeps one small link per cover (TMDb 92 px, Open Library "S"). Every provider serves the
// same picture larger, so whoever draws one asks for the size it needs. Pure.

const TMDB = [92, 154, 185, 342, 500, 780];
const APPLE = [100, 200, 300, 600, 1000];
const ARCHIVE = [250, 500, 1200];
const atLeast = (sizes, px) => sizes.find((s) => s >= px) || sizes.at(-1);

/** The same cover, at least `px` device pixels wide where the provider has it. Unknown links pass through. */
export const coverAt = (url, px) => {
  if (!url) return url;
  if (url.includes('image.tmdb.org'))
    return url.replace(/\/t\/p\/w\d+\//, `/t/p/w${atLeast(TMDB, px)}/`);
  if (url.includes('covers.openlibrary.org'))
    return url.replace(/-[SML]\.jpg/, `-${px <= 40 ? 'S' : px <= 180 ? 'M' : 'L'}.jpg`);
  if (url.includes('mzstatic.com')) {
    const s = atLeast(APPLE, px);
    return url.replace(/\/\d+x\d+bb\./, `/${s}x${s}bb.`);
  }
  if (url.includes('coverartarchive.org'))
    return url.replace(/\/front-\d+/, `/front-${atLeast(ARCHIVE, px)}`);
  return url;
};

/** For an <img> this many CSS px wide, on this screen (sharper than 2x can't be told apart at these sizes). */
export const coverFor = (url, cssPx) =>
  coverAt(url, Math.ceil(cssPx * Math.min(2, window.devicePixelRatio || 1)));
