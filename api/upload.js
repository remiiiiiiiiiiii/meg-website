// POST /api/upload?name=photo.jpg   body: the image bytes (already resized by the browser)
// Stores the image as a Git blob (or a local file) and returns the path it will have on the site.
// The image only becomes part of the site when the section that uses it is saved.
import crypto from 'node:crypto';
import { route, send, requireMethod, readRaw, checkCsrf, ApiError } from './_lib/http.js';
import { requireAuth } from './_lib/auth.js';
import { getStore } from './_lib/store.js';
import { UPLOAD_DIR } from './_lib/content.js';

export const MAX_UPLOAD = 4 * 1024 * 1024;

export function sniff(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'webp';
  return null;
}

// The photo must also end the way its kind of file ends. The admin always sends a photo it has
// re-drawn itself, so a real one always passes; a header glued onto other data does not.
export function wellFormed(buf, ext) {
  if (ext === 'jpg') return buf[buf.length - 2] === 0xff && buf[buf.length - 1] === 0xd9;
  if (ext === 'png') return buf.subarray(buf.length - 8, buf.length - 4).toString('latin1') === 'IEND';
  if (ext === 'webp') return buf.readUInt32LE(4) + 8 === buf.length;
  return false;
}

export function safeName(original, ext) {
  const stem = String(original || 'photo').replace(/\.[^.]*$/, '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'photo';
  return `${stem}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
}

export default route(async (req, res) => {
  requireMethod(req, 'POST');
  requireAuth(req, process.env, res);
  checkCsrf(req);
  const store = getStore();
  const url = new URL(req.url, 'http://x');
  const buf = await readRaw(req, MAX_UPLOAD);
  const ext = sniff(buf);
  if (!ext) throw new ApiError(415, 'bad_image', 'Only JPEG, PNG or WebP photos can be added.');
  if (!wellFormed(buf, ext)) throw new ApiError(415, 'bad_image', "That photo couldn't be read. Try a different file.");
  const path = `${UPLOAD_DIR}/${safeName(url.searchParams.get('name'), ext)}`;
  const blob = await store.putBlob(buf, path);
  send(res, 200, { path, blob, size: buf.length });
});
