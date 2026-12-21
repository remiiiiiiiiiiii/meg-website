// Responsive images, made at build time with sharp.
//
// Every photograph the pages use (a JPEG, PNG or WebP under assets/img/, Megan's uploads included) gets smaller
// WebP copies at about 480, 800, 1200, 1600 and 2400 px wide, never wider than the original. Each copy's name
// carries a short hash of the original's bytes (gallery-04-800.3f2a1b9c.webp), so a changed photo gets new names
// and the one-year cache on /assets/img/ never serves an old picture. The original stays as the <img src>.
//
// The templates ask for copies through srcset() in src/templates/helpers.mjs. The build renders the pages once to
// collect those requests, makes the copies here, then renders again with the srcset attributes filled in.
// If sharp cannot load (or a photo cannot be read) the build warns and that page keeps the plain <img src>.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const WIDTHS = [480, 800, 1200, 1600, 2400];
export const QUALITY = 76;
// Part of every hash: changing how the copies are made gives every copy a new name.
const RECIPE = `webp q${QUALITY} v1`;
export const RASTER = /^assets\/img\/.+\.(jpe?g|png|webp)$/i;

/** The widths to make for a photo `original` px wide: each asked width below it, plus the original width as the largest copy (at most the widest asked). */
export function pickWidths(original, widths = WIDTHS) {
  if (!(original > 0)) return [];
  const max = Math.max(...widths);
  const out = widths.filter((w) => w < original);
  out.push(Math.min(original, max));
  return [...new Set(out)].sort((a, b) => a - b);
}

/** 8 hex characters from the photo's bytes and the recipe: new bytes, new names. */
export const contentHash = (buf) => createHash('sha256').update(RECIPE).update(buf).digest('hex').slice(0, 8);

/** 'assets/img/uploads/a.jpg', 800, 'abcd1234' -> 'assets/img/uploads/a-800.abcd1234.webp' */
export function variantPath(rel, width, hash) {
  const dir = path.posix.dirname(rel);
  const base = path.posix.basename(rel).replace(/\.[^.]+$/, '');
  return `${dir}/${base}-${width}.${hash}.webp`;
}

/** sharp, or null (with the reason) when it cannot load on this machine. */
export async function loadSharp() {
  try {
    const mod = await import('sharp');
    return { sharp: mod.default || mod, error: null };
  } catch (e) {
    return { sharp: null, error: e };
  }
}

/**
 * Make the copies for every requested photo.
 *   requests: Map of 'assets/img/...' -> array of asked widths
 *   root: the repo; cacheDir: where finished copies are kept between builds (a copy whose name exists is reused)
 * Returns { variants: Map rel -> [{ w, url }], files: [rel of every copy], warnings: [text] }.
 */
export async function makeVariants(requests, { root, cacheDir, sharp }) {
  const variants = new Map();
  const files = [];
  const warnings = [];
  if (!sharp) return { variants, files, warnings };
  fs.mkdirSync(cacheDir, { recursive: true });
  const jobs = [];
  for (const [rel, widths] of requests) {
    if (!RASTER.test(rel)) continue;
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) continue;
    jobs.push((async () => {
      try {
        const buf = fs.readFileSync(abs);
        const hash = contentHash(buf);
        const meta = await sharp(buf).metadata();
        // a photo turned by its EXIF data is as wide as its height
        const original = (meta.orientation || 1) >= 5 ? meta.height : meta.width;
        const list = [];
        for (const w of pickWidths(original, widths)) {
          const url = variantPath(rel, w, hash);
          const cached = path.join(cacheDir, url);
          if (!fs.existsSync(cached)) {
            fs.mkdirSync(path.dirname(cached), { recursive: true });
            let out = await sharp(buf).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: QUALITY, alphaQuality: 90, effort: 4 }).toBuffer();
            // a WebP original at full width is kept as it is when re-encoding would only make it larger
            if (meta.format === 'webp' && w === original && out.length >= buf.length) out = buf;
            fs.writeFileSync(cached, out);
          }
          list.push({ w, url });
          files.push(url);
        }
        variants.set(rel, list);
      } catch (e) {
        warnings.push(`${rel}: ${e.message}`);
      }
    })());
  }
  await Promise.all(jobs);
  return { variants, files, warnings };
}

/** Copy the made copies from the cache into dist/, beside their originals. */
export function copyVariants(files, { cacheDir, dist }) {
  for (const rel of files) {
    const to = path.join(dist, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(cacheDir, rel), to);
  }
}
