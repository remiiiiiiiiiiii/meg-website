// Security audit checks (Part 3 of the hand-over pass). Each test names the audit item it backs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { repo } from './helpers.js';
import * as pages from '../src/templates/pages.mjs';
import { todayIn } from '../admin/rules.js';
import { readVercel, headerValue } from '../scripts/csp.mjs';
import content from '../api/content.js';
import upload from '../api/upload.js';
import logout from '../api/logout.js';
import login from '../api/login.js';
import { signSession, COOKIE_NAME } from '../api/_lib/auth.js';
import { call, setEnv, CSRF, tempRoot } from './helpers.js';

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
const renderAll = (ctx) => PAGES.map((p) => [p, pages[p](ctx)]);
const tags = (html) => [...html.matchAll(/<([a-zA-Z][\w-]*)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*\/?>/g)];

test('audit 5: a hostile title, alt text or caption cannot add a tag or break out of an attribute', () => {
  const evil = '"><img src=x onerror=alert(1)><script>alert(2)</script>\' onmouseover=\'alert(3)';
  const ctx = loadCtx();
  const skip = /(^|\.)(date|time|id|page|release_date|url|.*_url|cover|image|src|portrait|file|listen_video|listen_poster|intro_image|form_endpoint|email|subjects)$/;
  (function walk(o, where) {
    for (const [k, v] of Object.entries(o)) {
      const at = where ? `${where}.${k}` : k;
      if (typeof v === 'string' && !skip.test(at) && !/^(today|year)$/.test(at)) o[k] = v + evil;
      else if (v && typeof v === 'object') walk(v, Array.isArray(o) ? where : at);
    }
  })(ctx, '');
  const clean = Object.fromEntries(renderAll(loadCtx()));
  for (const [page, html] of renderAll(ctx)) {
    // The same tags as with the real content: nothing added.
    const count = (h, t) => tags(h).filter((m) => m[1].toLowerCase() === t).length;
    for (const t of ['script', 'img', 'iframe', 'a']) assert.equal(count(html, t), count(clean[page], t), `${page}: <${t}> count`);
    for (const m of tags(html)) {
      const names = [...m[2].matchAll(/\s([^\s=>]+)(?:="[^"]*")?/g)].map((a) => a[1].toLowerCase());
      assert.ok(!names.some((n) => n.startsWith('on')), `${page}: event handler attribute in <${m[1]}${m[2]}>`);
    }
  }
});

test('audit 6: every link that opens a new tab has rel="noopener"', () => {
  for (const [page, html] of renderAll(loadCtx())) {
    for (const m of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) assert.match(m[0], /rel="[^"]*noopener/, `${page}: ${m[0]}`);
  }
});

test('audit 7: no route redirects anywhere it is told to (no open redirect)', () => {
  const v = readVercel();
  assert.equal(v.redirects, undefined, 'vercel.json has no redirects');
  for (const f of fs.readdirSync(path.join(repo, 'api'), { recursive: true }).filter((f) => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(repo, 'api', f), 'utf8');
    assert.doesNotMatch(src, /Location|statusCode\s*=\s*30\d|redirect\(/, `api/${f}`);
  }
  for (const f of ['assets/js/main.js', 'assets/js/video.js', 'assets/js/audio.js', 'assets/js/motion.js', 'admin/app.js']) {
    const src = fs.readFileSync(path.join(repo, f), 'utf8');
    // The only navigation is the contact form's mailto: fallback.
    for (const m of src.matchAll(/location(?:\.href)?\s*=(?!=)\s*([^;]+)/g)) assert.match(m[1], /^href$/, `${f}: ${m[0]}`);
  }
});

test('audit 10: every script is a file of this site (no CDN scripts)', () => {
  for (const [page, html] of renderAll(loadCtx())) {
    for (const m of html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/g)) assert.match(m[1], /^assets\/js\/[\w./-]+\?v=[0-9a-f]{10}$/, `${page}: ${m[1]}`);
  }
  const admin = fs.readFileSync(path.join(repo, 'admin/index.html'), 'utf8');
  for (const m of admin.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/g)) assert.match(m[1], /^\/admin\//);
});

test('audit 13: the GitHub token is only used for this repo\'s contents and git data (Contents: read and write)', () => {
  const src = fs.readFileSync(path.join(repo, 'api/_lib/store.js'), 'utf8');
  assert.match(src, /const base = `https:\/\/api\.github\.com\/repos\/\$\{repo\}`;/);
  const refPath = /const refPath = `([^`]+)`/.exec(src)[1];
  const calls = [...src.matchAll(/gh\('(GET|POST|PATCH|PUT|DELETE)', (`[^`]+`|'[^']+'|refPath)/g)]
    .map((m) => `${m[1]} ${(m[2] === 'refPath' ? refPath : m[2].slice(1, -1)).replace(/\$\{[^}]+\}/g, ':x')}`);
  const allowed = new Set(['GET /git/ref/heads/:x', 'GET /contents/:x?ref=:x', 'GET /git/commits/:x', 'POST /git/blobs', 'POST /git/trees', 'POST /git/commits', 'PATCH /git/refs/heads/:x']);
  assert.ok(calls.length >= 7);
  for (const c of calls) assert.ok(allowed.has(c), `unexpected GitHub call ${c}`);
  // The token never goes anywhere but that header, and is never logged.
  const uses = [...src.matchAll(/env\.GITHUB_TOKEN/g)].map((m) => src.slice(src.lastIndexOf('\n', m.index) + 1, src.indexOf('\n', m.index)).trim());
  assert.equal(uses.length, 2, 'read twice: the config check and the Authorization header');
  assert.match(uses[0], /^if \(!env\.GITHUB_TOKEN\) return "/);
  assert.equal(uses[1], 'Authorization: `Bearer ${env.GITHUB_TOKEN}`,');
  assert.doesNotMatch(src, /console\.[a-z]+\([^)]*(token|GITHUB_TOKEN|headers)/i);
});

test('audit 2: no .env or .DS_Store in git, and both are ignored', () => {
  const ignore = fs.readFileSync(path.join(repo, '.gitignore'), 'utf8').split('\n');
  for (const p of ['.env', '.env.*', '.DS_Store', 'node_modules/', 'dist/']) assert.ok(ignore.includes(p), p);
  let files = [];
  try { files = execFileSync('git', ['ls-files'], { cwd: repo, encoding: 'utf8' }).split('\n'); } catch { return; } // not a git checkout
  assert.deepEqual(files.filter((f) => /(^|\/)(\.env(\..*)?|\.DS_Store)$/.test(f) && !f.endsWith('.env.example')), []);
});

test('audit 14: /api answers carry X-Robots-Tag noindex; /admin too', () => {
  const v = readVercel();
  assert.equal(headerValue(v, '/api/(.*)', 'X-Robots-Tag'), 'noindex, nofollow');
  assert.equal(headerValue(v, '/admin(.*)', 'X-Robots-Tag'), 'noindex, nofollow');
  assert.match(fs.readFileSync(path.join(repo, 'admin/index.html'), 'utf8'), /<meta name="robots" content="noindex, nofollow">/);
});

// One run of the real dev server (it builds dist/ first): robots.txt, what it serves and what it refuses.
test('audit 2, 3, 8, 14: the dev server serves only site files, refuses traversal, and sends the headers', { timeout: 60000 }, async () => {
  const port = 20000 + Math.floor(Math.random() * 20000);
  const child = spawn(process.execPath, ['scripts/dev.mjs'], {
    cwd: repo, env: { ...process.env, ADMIN_PASSWORD: crypto.randomBytes(12).toString('hex'), PORT: String(port), HOST: '' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('dev server did not start')), 45000);
      child.stdout.on('data', (d) => { if (/Dev server:/.test(String(d))) { clearTimeout(t); resolve(); } });
      child.on('exit', (c) => reject(new Error(`dev server exited ${c}`)));
    });
    const B = `http://127.0.0.1:${port}`;
    const robots = await (await fetch(`${B}/robots.txt`)).text();
    assert.match(robots, /^User-agent: \*$/m);
    assert.match(robots, /^Disallow: \/admin$/m);
    assert.match(robots, /^Disallow: \/api\/$/m);
    assert.equal(robots.match(/Disallow/g).length, 2, 'public pages stay crawlable');
    for (const p of ['/admin/vendor/..%2f..%2fpackage.json', '/admin/..%2fpackage.json', '/..%2fpackage.json', '/assets/..%2f..%2f.gitignore',
      '/admin/README.md', '/admin/.screens/x', '/%E0%A4%A', '/package.json', '/.env', '/.git/HEAD', '/api/_lib/auth.js', '/assets/.DS_Store', '/assets/js/vendor/README.md']) {
      assert.equal((await fetch(B + p)).status, 404, p);
    }
    for (const p of ['/', '/listen', '/admin', '/admin/app.js', '/assets/css/styles.css']) assert.equal((await fetch(B + p)).status, 200, p);
    const home = await fetch(`${B}/`);
    assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
    assert.equal(home.headers.get('x-frame-options'), 'DENY');
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    const admin = await fetch(`${B}/admin`);
    assert.match(admin.headers.get('content-security-policy'), /^default-src 'none'; script-src 'self';/);
    assert.equal(admin.headers.get('x-frame-options'), 'DENY');
    assert.match(admin.headers.get('strict-transport-security'), /max-age=/);
  } finally {
    child.kill();
  }
});

test('audit 1: every api route refuses a request without a valid session (none, junk, forged, expired, idle, other secret)', async () => {
  const env = { ADMIN_PASSWORD: crypto.randomBytes(12).toString('hex'), ADMIN_SECRET: crypto.randomBytes(16).toString('hex'), CONTENT_BACKEND: 'fs', ADMIN_LOGIN_DELAY_MS: '0' };
  const root = tempRoot();
  const restore = setEnv({ ...env, CONTENT_ROOT: root });
  const before = fs.readFileSync(path.join(root, 'content/site.json'), 'utf8');
  try {
    const now = Date.now();
    const t = Math.floor(now / 1000);
    const cookies = {
      none: null,
      junk: 'garbage',
      forged: `v2.${t}.${t + 3600}.${'0'.repeat(64)}`,
      expired: signSession(env, now - 8 * 86400 * 1000),
      idle: signSession(env, now - 25 * 3600 * 1000),
      'other secret': signSession({ ...env, ADMIN_SECRET: 'another' }, now),
    };
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0xff, 0xd9]);
    for (const [kind, value] of Object.entries(cookies)) {
      const headers = { ...CSRF, ...(value && { cookie: `${COOKIE_NAME}=${value}` }) };
      const tries = [
        [content, { method: 'GET', url: '/api/content', headers }],
        [content, { method: 'GET', url: '/api/content?name=site', headers }],
        [content, { method: 'PUT', url: '/api/content?name=site', headers, body: { data: {}, head: 'x' } }],
        [upload, { method: 'POST', url: '/api/upload?name=a.jpg', headers, body: jpeg }],
      ];
      for (const [handler, opts] of tries) {
        const r = await call(handler, opts);
        assert.equal(r.statusCode, 401, `${kind} ${opts.method} ${opts.url}`);
        assert.equal(r.json.error, 'login');
      }
      const who = await call(login, { method: 'GET', url: '/api/login', headers });
      assert.deepEqual(who.json, { signedIn: false }, kind);
    }
    // A real session gets in (so the refusals above are about the cookie, not a broken setup).
    const good = await call(content, { method: 'GET', url: '/api/content?name=site', headers: { ...CSRF, cookie: `${COOKIE_NAME}=${signSession(env, now)}` } });
    assert.equal(good.statusCode, 200);
    // Logout needs no session (it only clears the cookie) but does need the CSRF header.
    assert.equal((await call(logout, { method: 'POST', url: '/api/logout' })).statusCode, 403);
    assert.equal((await call(logout, { method: 'POST', url: '/api/logout', headers: CSRF })).statusCode, 200);
    assert.equal(fs.readFileSync(path.join(root, 'content/site.json'), 'utf8'), before, 'nothing written');
    assert.ok(!fs.existsSync(path.join(root, 'assets/img/uploads')), 'no upload stored');
  } finally { restore(); }
});
