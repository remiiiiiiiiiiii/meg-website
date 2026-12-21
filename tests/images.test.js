// Responsive images: the build makes WebP copies of every photo the pages use (scripts/images.mjs) and the
// templates list them in srcset (srcset() in src/templates/helpers.mjs). Without sharp the pages keep plain <img src>.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { repo } from './helpers.js';
import { pickWidths, contentHash, variantPath, makeVariants, copyVariants, loadSharp, WIDTHS } from '../scripts/images.mjs';
import { srcset, imageRequests, setImageVariants, SIZES } from '../src/templates/helpers.mjs';
import * as pages from '../src/templates/pages.mjs';
import { todayIn } from '../admin/rules.js';

function loadCtx() {
  const ctx = {};
  for (const f of fs.readdirSync(path.join(repo, 'content')).filter((f) => f.endsWith('.json') && f !== 'schema.json')) {
    ctx[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(repo, 'content', f), 'utf8'));
  }
  ctx.today = todayIn();
  ctx.year = ctx.today.slice(0, 4);
  return ctx;
}
const ALL = ['home', 'album', 'biography', 'contact', 'discography', 'gallery', 'listen', 'press', 'schedule', 'teaching', 'video'];

test('pickWidths never goes past the original and ends on it (at most 2400)', () => {
  assert.deepEqual(pickWidths(3000), [480, 800, 1200, 1600, 2400]);
  assert.deepEqual(pickWidths(2400), [480, 800, 1200, 1600, 2400]);
  assert.deepEqual(pickWidths(1066), [480, 800, 1066]);
  assert.deepEqual(pickWidths(300), [300]);
  assert.deepEqual(pickWidths(320, [80, 160, 240]), [80, 160, 240]);
  assert.deepEqual(pickWidths(0), []);
  for (const w of [1, 479, 480, 481, 999, 1600, 5000]) {
    const out = pickWidths(w);
    assert.ok(out.length > 0 && out.every((x) => x <= w && x <= Math.max(...WIDTHS)), `${w}: ${out}`);
  }
});

test('a copy is named after its photo, its width and a hash of the bytes; new bytes give a new name', () => {
  const a = contentHash(Buffer.from('photo one'));
  const b = contentHash(Buffer.from('photo two'));
  assert.match(a, /^[0-9a-f]{8}$/);
  assert.notEqual(a, b);
  assert.equal(contentHash(Buffer.from('photo one')), a);
  assert.equal(variantPath('assets/img/uploads/stage-k3j.jpg', 800, a), `assets/img/uploads/stage-k3j-800.${a}.webp`);
  assert.notEqual(variantPath('assets/img/x.png', 480, a), variantPath('assets/img/x.png', 480, b));
});

test('makeVariants writes WebP copies no wider than the original, keeps transparency, and renames on new bytes', async () => {
  const { sharp } = await loadSharp();
  assert.ok(sharp, 'sharp is a dependency and loads here');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'meg-img-'));
  const cacheDir = path.join(root, 'cache');
  const dist = path.join(root, 'dist');
  fs.mkdirSync(path.join(root, 'assets/img/uploads'), { recursive: true });
  const photo = (color) => sharp({ create: { width: 1000, height: 600, channels: 3, background: color } }).jpeg().toBuffer();
  fs.writeFileSync(path.join(root, 'assets/img/uploads/a.jpg'), await photo('#336'));
  fs.writeFileSync(path.join(root, 'assets/img/mouse.png'), await sharp({ create: { width: 320, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer());
  const asks = new Map([['assets/img/uploads/a.jpg', WIDTHS], ['assets/img/mouse.png', [80, 160, 240]], ['assets/img/missing.jpg', WIDTHS]]);

  const first = await makeVariants(asks, { root, cacheDir, sharp });
  assert.deepEqual(first.warnings, []);
  assert.deepEqual(first.variants.get('assets/img/uploads/a.jpg').map((v) => v.w), [480, 800, 1000]);
  assert.deepEqual(first.variants.get('assets/img/mouse.png').map((v) => v.w), [80, 160, 240]);
  assert.equal(first.variants.has('assets/img/missing.jpg'), false);
  copyVariants(first.files, { cacheDir, dist });
  for (const rel of first.files) {
    const meta = await sharp(path.join(dist, rel)).metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, Number(/-(\d+)\.[0-9a-f]{8}\.webp$/.exec(rel)[1]));
    if (rel.includes('mouse')) assert.equal(meta.hasAlpha, true, 'the mouse keeps its transparent ground');
  }

  fs.writeFileSync(path.join(root, 'assets/img/uploads/a.jpg'), await photo('#633'));
  const second = await makeVariants(asks, { root, cacheDir, sharp });
  const names = (r) => r.variants.get('assets/img/uploads/a.jpg').map((v) => v.url);
  assert.ok(names(second).every((n, i) => n !== names(first)[i]), 'a changed photo gets new file names');
  assert.deepEqual(second.variants.get('assets/img/mouse.png'), first.variants.get('assets/img/mouse.png'), 'an unchanged photo keeps its names');
  fs.rmSync(root, { recursive: true, force: true });
});

test('without sharp no copies are made and every page keeps its plain <img src>', async () => {
  const out = await makeVariants(new Map([['assets/img/meg-hero.jpg', WIDTHS]]), { root: repo, cacheDir: os.tmpdir(), sharp: null });
  assert.equal(out.variants.size, 0);
  setImageVariants(out.variants);
  const ctx = loadCtx();
  for (const p of ALL) {
    const html = pages[p](ctx);
    assert.doesNotMatch(html, /srcset=/, p);
  }
  const home = pages.home(ctx);
  assert.match(home, new RegExp(`<img src="${ctx.site.hero.image}"[^>]*fetchpriority="high"`));
  assert.match(home, /<link rel="preload" as="image" href="assets\/img\/[^"]+" fetchpriority="high">/);
  assert.equal(srcset('https://image-cdn-ak.spotifycdn.com/image/x', SIZES.sleeve), '', 'a remote cover is left alone');
});

test('with copies, every local photo on every page lists them in srcset with sizes; the home portrait is preloaded', () => {
  const ctx = loadCtx();
  setImageVariants(new Map());
  for (const p of ALL) pages[p](ctx);
  const fake = new Map([...imageRequests()].map(([rel, ws]) => [rel, ws.slice(0, 2).map((w) => ({ w, url: variantPath(rel, w, 'abcd1234') }))]));
  setImageVariants(fake);
  try {
    for (const p of ALL) {
      const html = pages[p](ctx);
      for (const tag of html.match(/<img [^>]*>/g) || []) {
        const src = /src="([^"]+)"/.exec(tag)[1];
        if (/^https?:/.test(src) || tag.includes('data-lightbox-img')) continue;
        assert.match(tag, /srcset="[^"]+ \d+w[^"]*" sizes="[^"]+"/, `${p}: ${tag.slice(0, 120)}`);
      }
    }
    const home = pages.home(ctx);
    const img = /<img src="[^"]+" srcset="([^"]+)" sizes="([^"]+)"[^>]*fetchpriority="high"/.exec(home);
    assert.ok(img, 'the portrait has srcset');
    assert.ok(home.includes(`imagesrcset="${img[1]}" imagesizes="${img[2]}"`), 'the preload matches the portrait');
    assert.equal((home.match(/rel="preload" as="image"/g) || []).length, 1);
    assert.doesNotMatch(home.split('<main')[1], /fetchpriority="high"[^>]*loading="lazy"|loading="lazy"[^>]*fetchpriority="high"/);
    for (const p of ALL.filter((x) => x !== 'home')) assert.doesNotMatch(pages[p](ctx), /rel="preload" as="image"/, p);
  } finally {
    setImageVariants(new Map());
  }
});
