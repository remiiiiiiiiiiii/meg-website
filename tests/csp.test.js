// Finding 14: the admin page has a Content-Security-Policy that allows only what it really loads.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { repo } from './helpers.js';

const vercel = JSON.parse(fs.readFileSync(path.join(repo, 'vercel.json'), 'utf8'));
const rule = vercel.headers.find((h) => h.source === '/admin(.*)');
const csp = rule.headers.find((h) => h.key === 'Content-Security-Policy')?.value || '';
const directives = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).filter((d) => d[0]).map(([k, ...v]) => [k, v]));

test('finding 14: /admin sends a strict Content-Security-Policy', () => {
  assert.ok(csp, 'a policy is set');
  assert.deepEqual(directives['default-src'], ["'none'"]);
  assert.deepEqual(directives['script-src'], ["'self'"]);
  assert.deepEqual(directives['connect-src'], ["'self'"]);
  assert.deepEqual(directives['frame-ancestors'], ["'none'"]);
  assert.deepEqual(directives['base-uri'], ["'none'"]);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|\*/);
  // The other admin headers are still there.
  for (const k of ['X-Frame-Options', 'X-Robots-Tag', 'Referrer-Policy', 'X-Content-Type-Options', 'Cache-Control']) {
    assert.ok(rule.headers.some((h) => h.key === k), k);
  }
});

test('finding 14: everything admin/index.html loads from elsewhere is allowed, nothing more', () => {
  const html = fs.readFileSync(path.join(repo, 'admin/index.html'), 'utf8');
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, 'no inline scripts');
  assert.doesNotMatch(html, /\sstyle=|\son[a-z]+=/i, 'no inline styles or handlers');
  const stylesheets = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
  const remote = stylesheets.filter((u) => /^https:/.test(u)).map((u) => new URL(u.replace(/&amp;/g, '&')).origin);
  assert.deepEqual([...new Set(remote)].sort(), ['https://api.fontshare.com', 'https://fonts.googleapis.com']);
  for (const origin of remote) assert.ok(directives['style-src'].includes(origin), origin);
  // The font files those stylesheets point at (checked by hand on 21 Dec 2026).
  assert.deepEqual(directives['font-src'].sort(), ['cdn.fontshare.com', 'fonts.gstatic.com']);
  for (const src of [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map((m) => m[1])) assert.match(src, /^\/admin\//);
  // Photos: the site's own, blob: previews of new uploads, and https:// covers.
  assert.deepEqual(directives['img-src'].sort(), ["'self'", 'blob:', 'https:']);
});

test('finding 14: the dev server sends the same headers for /admin', () => {
  const dev = fs.readFileSync(path.join(repo, 'scripts/dev.mjs'), 'utf8');
  assert.match(dev, /productionHeaders\(url\.pathname\)/);
});
