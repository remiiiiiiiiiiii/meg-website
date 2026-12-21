// The public pages' Content-Security-Policy and security headers in vercel.json, and the checks that keep the
// policy in step with what the pages load. The browser run (zero violations on every page) is in admin/README.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { repo } from './helpers.js';
import * as pages from '../src/templates/pages.mjs';
import { todayIn } from '../admin/rules.js';
import {
  readVercel, publicCsp, directives, headerValue, inlineScriptHashes, inlineScriptProblems, contentHostProblems, allows, PUBLIC_SOURCE,
} from '../scripts/csp.mjs';

const vercel = readVercel();
const csp = publicCsp(vercel);
const d = directives(csp);

function loadCtx() {
  const ctx = {};
  for (const f of fs.readdirSync(path.join(repo, 'content')).filter((f) => f.endsWith('.json') && f !== 'schema.json')) {
    ctx[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(repo, 'content', f), 'utf8'));
  }
  ctx.today = todayIn();
  ctx.year = ctx.today.slice(0, 4);
  return ctx;
}
const PAGES = ['home', 'album', 'biography', 'contact', 'discography', 'gallery', 'listen', 'press', 'schedule', 'teaching', 'video'];
const rendered = (ctx = loadCtx()) => PAGES.map((p) => [p, pages[p](ctx)]);
// The same reading of "source" as scripts/dev.mjs.
const matches = (source, p) => new RegExp(`^${source}$`).test(p);

test('public CSP: vercel.json sets one for every route but /admin', () => {
  assert.ok(csp, 'a policy is set on the public rule');
  for (const p of ['/', '/listen', '/video', '/assets/css/styles.css', '/version.json', '/api/login', '/robots.txt']) assert.ok(matches(PUBLIC_SOURCE, p), p);
  for (const p of ['/admin', '/admin/', '/admin/app.js']) assert.ok(!matches(PUBLIC_SOURCE, p), p);
  // /admin keeps its own stricter policy.
  assert.match(headerValue(vercel, '/admin(.*)', 'Content-Security-Policy'), /^default-src 'none'; script-src 'self';/);
});

test('public CSP: scripts only from the site and hashed inline scripts, never unsafe-inline or eval', () => {
  assert.deepEqual(d['default-src'], ["'none'"]);
  assert.equal(d['script-src'][0], "'self'");
  for (const s of d['script-src'].slice(1)) assert.match(s, /^'sha256-[A-Za-z0-9+/]{43}='$/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|unsafe-hashes|strict-dynamic/);
  assert.ok(!Object.values(d).flat().includes('*'), 'no bare *');
  assert.ok(!Object.values(d).flat().includes('https:'), 'no whole scheme');
  assert.deepEqual(d['object-src'], ["'none'"]);
  assert.deepEqual(d['base-uri'], ["'self'"]);
  assert.deepEqual(d['frame-ancestors'], ["'none'"]);
  assert.deepEqual(d['form-action'], ["'self'"]);
  assert.deepEqual(d['connect-src'], ["'self'"]);
  assert.deepEqual(d['media-src'], ["'self'"]);
  assert.deepEqual(d['frame-src'], ['https://www.youtube-nocookie.com']);
  assert.deepEqual(d['style-src'], ["'self'", 'https://api.fontshare.com', 'https://fonts.googleapis.com']);
  assert.deepEqual(d['font-src'], ['https://cdn.fontshare.com', 'https://fonts.gstatic.com']);
});

test('public CSP: every inline script the pages run has its hash in script-src', () => {
  const hashes = new Set();
  for (const [page, html] of rendered()) {
    for (const h of inlineScriptHashes(html)) {
      assert.ok(d['script-src'].includes(h), `${page}: inline script ${h} is not in vercel.json. Add it or move the script to a file`);
      hashes.add(h);
    }
  }
  assert.equal(hashes.size, 1, 'one inline script (BOOT in layout.mjs) on every page');
  assert.deepEqual(d['script-src'].slice(1), [...hashes], 'no hash left over for a script that is gone');
});

test('public CSP: the video list is a JSON data block, not a script, and it parses', () => {
  const html = pages.video(loadCtx());
  const m = /<script type="application\/json" id="meg-videos">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, 'data block present');
  assert.ok(JSON.parse(m[1]).length > 0);
  assert.doesNotMatch(html, /window\.MEG_VIDEOS/);
  const js = fs.readFileSync(path.join(repo, 'assets/js/video.js'), 'utf8');
  assert.match(js, /getElementById\("meg-videos"\)/);
});

test('public CSP: a video title cannot close the data block', () => {
  const ctx = loadCtx();
  ctx.videos.videos[0].title = '</script><script>alert(1)</script>';
  const html = pages.video(ctx);
  assert.equal(inlineScriptHashes(html).length, 1, 'still only BOOT runs');
  assert.doesNotMatch(html.split('id="meg-videos">')[1].split('</script>')[0], /</);
});

test('public CSP: every remote image, stylesheet and frame the pages use is allowed', () => {
  const self = 'https://sterlingflute.com';
  for (const [page, html] of rendered()) {
    for (const [, url] of html.matchAll(/<img[^>]*\ssrc="(https?:[^"]+)"/g)) assert.ok(allows(d['img-src'], url, self), `${page}: img ${url}`);
    let sheets = 0;
    for (const [, a, b] of html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"|<link[^>]*href="([^"]+)"[^>]*rel="stylesheet"/g)) {
      const url = (a || b).replace(/&amp;/g, '&');
      assert.ok(allows(d['style-src'], url, self), `${page}: stylesheet ${url}`);
      sheets++;
    }
    assert.equal(sheets, 3, `${page}: the two font stylesheets and styles.css`);
    for (const [, url] of html.matchAll(/<(?:audio|source|video)[^>]*\ssrc="([^"]+)"/g)) assert.ok(allows(d['media-src'], url, self), `${page}: media ${url}`);
  }
  // The players and thumbnails video.js makes.
  assert.ok(allows(d['frame-src'], 'https://www.youtube-nocookie.com/embed/abc?rel=0'));
  assert.ok(allows(d['img-src'], 'https://img.youtube.com/vi/abc/hqdefault.jpg'));
  // The noise textures in styles.css are data: SVGs.
  assert.ok(d['img-src'].includes('data:'));
  assert.deepEqual(contentHostProblems(loadCtx(), csp), [], 'content uses no host the policy blocks');
});

test('public CSP: a cover from a new host or a form service is reported by the build check', () => {
  const ctx = loadCtx();
  ctx.recordings.orchestral[0].cover = 'https://i.scdn.co/image/abc';
  ctx.contact.form_endpoint = 'https://formspree.io/f/xyz';
  const problems = contentHostProblems(ctx, csp);
  assert.ok(problems.some((p) => /i\.scdn\.co.*img-src/.test(p)));
  assert.ok(problems.some((p) => /formspree\.io.*connect-src/.test(p)));
});

test('public CSP: the build stops on an inline script the policy does not list', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meg-csp-'));
  fs.writeFileSync(path.join(dir, 'a.html'), '<script>alert(1)</script><script type="application/json">{"x":1}</script><script src="x.js"></script>');
  const problems = inlineScriptProblems(dir, csp);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /a\.html: an inline script with hash 'sha256-/);
  const build = fs.readFileSync(path.join(repo, 'scripts/build.mjs'), 'utf8');
  assert.match(build, /inlineScriptProblems\(dist\)[\s\S]*process\.exit\(1\)/);
});

test('security headers: site-wide on every route, admin included', () => {
  const site = vercel.headers.find((h) => h.source === '/(.*)');
  const get = (k) => site.headers.find((h) => h.key === k)?.value;
  assert.match(get('Strict-Transport-Security'), /^max-age=(\d+); includeSubDomains$/);
  assert.ok(Number(/max-age=(\d+)/.exec(get('Strict-Transport-Security'))[1]) >= 31536000);
  assert.equal(get('Permissions-Policy'), 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  // The public pages: the rest. /admin has its own (same-origin referrer, DENY, nosniff).
  assert.equal(headerValue(vercel, PUBLIC_SOURCE, 'X-Content-Type-Options'), 'nosniff');
  assert.equal(headerValue(vercel, PUBLIC_SOURCE, 'Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(headerValue(vercel, PUBLIC_SOURCE, 'X-Frame-Options'), 'DENY');
  // No two rules that match the same path set the same header (Vercel would apply both).
  for (const p of ['/', '/listen', '/admin', '/admin/app.js', '/api/content']) {
    const keys = vercel.headers.filter((r) => matches(r.source, p)).flatMap((r) => r.headers.map((h) => h.key.toLowerCase()));
    assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], p);
  }
});

test('security headers: the dev server sends every matching vercel.json rule, so CSP problems show locally', () => {
  const dev = fs.readFileSync(path.join(repo, 'scripts/dev.mjs'), 'utf8');
  assert.match(dev, /for \(const rule of VERCEL_HEADERS\)/);
  assert.match(dev, /new RegExp\(`\^\$\{rule\.source\}\$`\)/);
});
