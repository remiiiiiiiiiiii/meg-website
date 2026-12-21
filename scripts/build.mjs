// Build: content/*.json + src/templates/*.mjs  ->  dist/
//
// Templating: plain JavaScript template literals (no template engine).
//   src/templates/layout.mjs   page shell (head, nav, footer, scripts)
//   src/templates/pages.mjs    one function per page, returns an HTML string
//   src/templates/parts.mjs    fragments reused across pages (concert rows, cards)
//   src/templates/helpers.mjs  esc() for plain text, md()/mdi() for Markdown (marked)
// Every text value from content/*.json passes through esc() or Markdown, never raw. The Markdown
// renderer shows HTML in the text as text and keeps only http, https, mailto, tel and relative links.
//
// Steps: read every content/*.json (a bad file stops the build and names it),
// check each against content/schema.json (scripts/validate-content.mjs),
// render the 11 pages (with WebP copies of every photo they use, scripts/images.mjs), copy assets/ (and admin/ if present) into dist/ (no hidden files or notes), write robots.txt,
// check every inline script against the Content-Security-Policy in vercel.json (scripts/csp.mjs),
// write dist/version.json { sha, built, committed } (committed: scripts/commit-date.mjs).
//
// Concerts: rows dated before today (build date, in Hong Kong) are dropped from the HTML, and
// main.js hides any row whose date has passed since the build (also by the date in Hong Kong).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pages from '../src/templates/pages.mjs';
import { validate } from './validate-content.mjs';
import { localFiles } from '../api/_lib/content.js';
import { SITE_ZONE, todayIn } from '../admin/rules.js';
import { commitDate } from './commit-date.mjs';
import { inlineScriptProblems, contentHostProblems } from './csp.mjs';
import { loadSharp, makeVariants, copyVariants } from './images.mjs';
import { imageRequests, setImageVariants } from '../src/templates/helpers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const contentDir = path.join(root, 'content');

// ---- load content -------------------------------------------------------
const ctx = {};
for (const file of fs.readdirSync(contentDir).filter((f) => f.endsWith('.json') && f !== 'schema.json').sort()) {
  const name = file.replace(/\.json$/, '');
  try {
    ctx[name] = JSON.parse(fs.readFileSync(path.join(contentDir, file), 'utf8'));
  } catch (e) {
    console.error(`content/${file} is not valid JSON: ${e.message}`);
    process.exit(1);
  }
}
const REQUIRED = ['site', 'home', 'concerts', 'gallery', 'biography', 'teaching', 'press', 'contact', 'album', 'recordings', 'videos'];
const missing = REQUIRED.filter((n) => !ctx[n]);
if (missing.length) {
  console.error(`Missing content files: ${missing.map((n) => `content/${n}.json`).join(', ')}`);
  process.exit(1);
}
const schema = JSON.parse(fs.readFileSync(path.join(contentDir, 'schema.json'), 'utf8'));
const problems = REQUIRED.flatMap((n) => validate(n, ctx[n], schema).map((e) => `content/${n}.json  ${e}`));
if (problems.length) {
  console.error(`Content does not match content/schema.json:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
// A path to a file that is not in the repo gives a missing photo, video or audio clip. The admin refuses
// new ones; this names any that are left (audio clips listed before their files arrive are expected).
const absent = REQUIRED.flatMap((n) => localFiles(ctx[n], schema.files[n].fields, n))
  .filter((r) => !fs.existsSync(path.join(root, r.value)));
if (absent.length) console.warn(`Files not in the repo (left off the site until they are added):\n  ${absent.map((r) => `${r.where}  ${r.value}`).join('\n  ')}`);

// "Today" is the date in Hong Kong (SITE_ZONE), the same rule as the admin and assets/js/main.js.
const now = new Date();
ctx.today = todayIn(SITE_ZONE, now);
ctx.year = ctx.today.slice(0, 4);

// ---- render -------------------------------------------------------------
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const PAGES = {
  'index.html': pages.home,
  'album.html': pages.album,
  'biography.html': pages.biography,
  'contact.html': pages.contact,
  'discography.html': pages.discography,
  'gallery.html': pages.gallery,
  'listen.html': pages.listen,
  'press.html': pages.press,
  'schedule.html': pages.schedule,
  'teaching.html': pages.teaching,
  'video.html': pages.video,
};
// Responsive images (scripts/images.mjs): a first render collects the photos the pages ask for, sharp makes their
// WebP copies (kept in node_modules/.cache between local builds), and the real render fills in srcset. Without
// sharp the build warns and the pages keep their plain <img src>, so a deploy never fails on it.
const imageCache = path.join(root, 'node_modules', '.cache', 'meg-images');
for (const render of Object.values(PAGES)) render(ctx);
const started = Date.now();
const { sharp, error: sharpError } = await loadSharp();
const copies = await makeVariants(imageRequests(), { root, cacheDir: imageCache, sharp });
if (!sharp) console.warn(`sharp did not load, so the photos have no smaller copies (plain <img src> only): ${sharpError.message}`);
if (copies.warnings.length) console.warn(`Photos left without smaller copies:\n  ${copies.warnings.join('\n  ')}`);
setImageVariants(copies.variants);
for (const [file, render] of Object.entries(PAGES)) {
  fs.writeFileSync(path.join(dist, file), render(ctx));
}

// ---- Content-Security-Policy (vercel.json) ----------------------------------
// An inline script the policy does not list would be blocked on the live site, so the build stops and names
// its hash (the deploy fails and the last good version stays live). A remote address the content uses that
// the policy blocks (a cover from a new host, a form service) is named as a warning.
const blocked = inlineScriptProblems(dist);
if (blocked.length) {
  console.error(`Content-Security-Policy would block an inline script. Add its hash to script-src in vercel.json, or move it to a file:\n  ${blocked.join('\n  ')}`);
  process.exit(1);
}
const hosts = contentHostProblems(ctx);
if (hosts.length) console.warn(`Content-Security-Policy in vercel.json would block (add the host there):\n  ${hosts.join('\n  ')}`);

// ---- static files -------------------------------------------------------
// Hidden files (.DS_Store and the like) and notes (*.md) are not site files, so they are not published.
const webFile = (src) => !path.basename(src).startsWith('.') && !src.endsWith('.md');
fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true, filter: webFile });
// The admin page is served from /admin. Only its web files are copied (not README.md, tests or screenshots).
if (fs.existsSync(path.join(root, 'admin'))) {
  fs.cpSync(path.join(root, 'admin'), path.join(dist, 'admin'), {
    recursive: true,
    filter: (src) => /\.(html|css|js|svg|woff2?)$/.test(src) || fs.statSync(src).isDirectory() && !path.basename(src).startsWith('.'),
  });
}

copyVariants(copies.files, { cacheDir: imageCache, dist });
if (sharp) console.log(`Images: ${copies.files.length} WebP copies of ${copies.variants.size} photos (${((Date.now() - started) / 1000).toFixed(1)} s)`);

// Crawlers: everything public, but not the editor or its api (both also send X-Robots-Tag: noindex).
fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /admin\nDisallow: /api/\n');

// `committed` is what the admin compares with a save's own commit date; `built` is kept for people.
const committed = await commitDate({ cwd: root });
fs.writeFileSync(
  path.join(dist, 'version.json'),
  JSON.stringify({ sha: process.env.VERCEL_GIT_COMMIT_SHA || 'local', built: now.toISOString(), ...(committed && { committed }) }) + '\n',
);

console.log(`Built ${Object.keys(PAGES).length} pages into dist/ (${ctx.today})`);
