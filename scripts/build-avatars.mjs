// Builds the preset avatars (spec §4.4) from the owner's originals in avatars-src/.
//
//   avatars-src/av01.jpg …   originals (jpg, jpeg, png or webp), named by their stable id
//   avatars-src/crops.json   optional per-id crop: { "av24": { "x": 0.5, "y": 0.65, "zoom": 1.6 } }
//                            x / y = crop centre as a fraction of width / height (default 0.5)
//                            zoom  = 1 is the largest square that fits; 2 is half that side
//
// Writes:
//   public/avatars/<id>-96.<hash>.webp, <id>-256.<hash>.webp    the web app (cache forever)
//   src/constants/avatars.json                                    id → files, for the web app
//   ../backend/src/assets/avatars/<id>.jpg                        256 px, for satori share cards
//   ../backend/src/assets/avatars/manifest.json                   ids + set version, for the API
//
// Ids are stored on users, so never rename or remove one without a migration. Swapping the art
// behind an id is safe: hashes change, browsers fetch the new file, share cards re-render.
//
// Run: npm run avatars   (needs ../backend checked out next to this repo)
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { cropBox } from './avatar-crop.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'avatars-src');
const WEB_OUT = join(root, 'public', 'avatars');
const WEB_MANIFEST = join(root, 'src', 'constants', 'avatars.json');
const API_OUT = join(root, '..', 'backend', 'src', 'assets', 'avatars');

const ID = /^av\d{2,}$/;
const EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const WEB_SIZES = { sm: 96, lg: 256 };
const CARD_SIZE = 256;

const hash8 = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 8);

const main = async () => {
  if (!existsSync(join(root, '..', 'backend', 'src'))) {
    throw new Error('../backend/src not found: check out the backend repo next to frontend/');
  }
  const crops = existsSync(join(SRC, 'crops.json'))
    ? JSON.parse(readFileSync(join(SRC, 'crops.json'), 'utf8'))
    : {};

  const files = readdirSync(SRC)
    .filter((f) => EXTS.has(extname(f).toLowerCase()))
    .map((f) => ({ file: f, id: f.slice(0, -extname(f).length) }))
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));

  const bad = files.filter((f) => !ID.test(f.id));
  if (bad.length) throw new Error(`Name avatars av01, av02, …: ${bad.map((f) => f.file)}`);
  const dupes = files.filter((f, i) => files.findIndex((g) => g.id === f.id) !== i);
  if (dupes.length) throw new Error(`Duplicate ids: ${dupes.map((f) => f.file)}`);
  const unknown = Object.keys(crops).filter((id) => !files.some((f) => f.id === id));
  if (unknown.length) throw new Error(`crops.json names missing avatars: ${unknown}`);
  if (!files.length) throw new Error('No images in avatars-src/');

  for (const dir of [WEB_OUT, API_OUT]) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
  }

  const web = {};
  const hashes = [];
  let webBytes = 0;
  for (const { file, id } of files) {
    // Apply any EXIF rotation first so the crop maths matches what people see.
    const upright = await sharp(join(SRC, file)).rotate().toBuffer({ resolveWithObject: true });
    const box = cropBox(upright.info.width, upright.info.height, crops[id]);
    if (box.width < WEB_SIZES.lg) {
      console.warn(`! ${id}: crop is ${box.width}px, under ${WEB_SIZES.lg}px: it will look soft`);
    }
    const square = sharp(upright.data).extract(box);

    web[id] = {};
    for (const [key, px] of Object.entries(WEB_SIZES)) {
      const buf = await square
        .clone()
        .resize(px, px, { kernel: 'lanczos3' })
        .webp({ quality: 82, effort: 6 })
        .toBuffer();
      const name = `${id}-${px}.${hash8(buf)}.webp`;
      writeFileSync(join(WEB_OUT, name), buf);
      web[id][key] = `/avatars/${name}`;
      hashes.push(name);
      webBytes += buf.length;
    }
    const card = await square
      .clone()
      .resize(CARD_SIZE, CARD_SIZE, { kernel: 'lanczos3' })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();
    writeFileSync(join(API_OUT, `${id}.jpg`), card);
    hashes.push(hash8(card));
  }

  // One version for the whole set: the API folds it into share-card cache keys.
  const version = hash8(hashes.join('|'));
  const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
  writeFileSync(WEB_MANIFEST, json({ version, avatars: web }));
  writeFileSync(join(API_OUT, 'manifest.json'), json({ version, ids: files.map((f) => f.id) }));

  console.log(
    `${files.length} avatars, set ${version}: ${(webBytes / 1024).toFixed(0)} kB of WebP in ` +
      `public/avatars, ${CARD_SIZE}px JPEGs in backend/src/assets/avatars`,
  );
};

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
