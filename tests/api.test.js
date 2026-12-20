import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import login, { fails } from '../api/login.js';
import content from '../api/content.js';
import upload, { sniff, safeName } from '../api/upload.js';
import { sessionCookie } from '../api/_lib/auth.js';
import { call, setEnv, CSRF, tempRoot } from './helpers.js';

const base = { ADMIN_PASSWORD: 'pw-test', ADMIN_SECRET: 's', ADMIN_LOGIN_DELAY_MS: '0' };
const authed = () => ({ ...CSRF, cookie: sessionCookie(base).split(';')[0] });

test('login: wrong password 401, right password sets the cookie', async () => {
  const restore = setEnv(base);
  try {
    let r = await call(login, { method: 'POST', headers: CSRF, body: { password: 'nope' } });
    assert.equal(r.statusCode, 401);
    assert.equal(r.headers['set-cookie'], undefined);
    r = await call(login, { method: 'POST', headers: CSRF, body: { password: 'pw-test' } });
    assert.equal(r.statusCode, 200);
    assert.match(r.headers['set-cookie'], /HttpOnly; Secure; SameSite=Strict/);
  } finally { restore(); }
});

test('login waits about a second on a wrong password', async () => {
  const restore = setEnv({ ...base, ADMIN_LOGIN_DELAY_MS: '1000' });
  try {
    const t = Date.now();
    await call(login, { method: 'POST', headers: CSRF, body: { password: 'nope' } });
    assert.ok(Date.now() - t >= 950);
  } finally { restore(); }
});

test('login: missing ADMIN_PASSWORD gives a plain message', async () => {
  const restore = setEnv({});
  try {
    const r = await call(login, { method: 'POST', headers: CSRF, body: { password: 'x' } });
    assert.equal(r.statusCode, 503);
    assert.match(r.json.message, /ADMIN_PASSWORD in Vercel/);
  } finally { restore(); }
});

test('every content route needs the cookie', async () => {
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs' });
  try {
    for (const method of ['GET', 'PUT']) {
      const r = await call(content, { method, url: '/api/content?name=concerts', headers: CSRF, body: method === 'PUT' ? {} : undefined });
      assert.equal(r.statusCode, 401, method);
    }
    const u = await call(upload, { method: 'POST', url: '/api/upload', headers: CSRF, body: Buffer.alloc(20) });
    assert.equal(u.statusCode, 401);
    const bad = await call(content, { url: '/api/content', headers: { ...CSRF, cookie: 'meg_admin=v1.9999999999.' + 'a'.repeat(64) } });
    assert.equal(bad.statusCode, 401);
  } finally { restore(); }
});

test('only collections in the schema are allowed', async () => {
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs' });
  try {
    for (const name of ['../package', 'schema', 'nope', 'concerts.json', '..%2Fsite', '__proto__', 'constructor', '']) {
      const r = await call(content, { url: `/api/content?name=${name}`, headers: authed() });
      assert.ok([404].includes(r.statusCode) || (name === '' && r.statusCode === 200), `${name} -> ${r.statusCode}`);
    }
    const ok = await call(content, { url: '/api/content?name=concerts', headers: authed() });
    assert.equal(ok.statusCode, 200);
    assert.ok(ok.json.fields.length > 0 && ok.json.head);
    const list = await call(content, { url: '/api/content', headers: authed() });
    assert.ok(list.json.collections.some((c) => c.name === 'concerts'));
  } finally { restore(); }
});

test('changes without the custom header, or from another site, are refused', async () => {
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs' });
  try {
    const cookie = sessionCookie(base).split(';')[0];
    let r = await call(content, { method: 'PUT', url: '/api/content?name=concerts', headers: { cookie }, body: {} });
    assert.equal(r.statusCode, 403);
    r = await call(content, { method: 'PUT', url: '/api/content?name=concerts', headers: { ...CSRF, cookie, origin: 'https://evil.example' }, body: {} });
    assert.equal(r.statusCode, 403);
    r = await call(login, { method: 'POST', headers: { origin: 'https://evil.example' }, body: { password: 'pw-test' } });
    assert.equal(r.statusCode, 403);
  } finally { restore(); }
});

test('schema rejection: bad date, missing required, unknown field, path tricks', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const get = await call(content, { url: '/api/content?name=concerts', headers: authed() });
    const { data, head } = get.json;
    const put = (d) => call(content, { method: 'PUT', url: '/api/content?name=concerts', headers: authed(), body: { data: d, head } });

    const badDate = structuredClone(data);
    badDate.concerts[0].date = '12/06/2026';
    let r = await put(badDate);
    assert.equal(r.statusCode, 422);
    assert.ok(r.json.problems.some((p) => /date/.test(p)));

    const missing = structuredClone(data);
    delete missing.heading;
    assert.equal((await put(missing)).statusCode, 422);

    const unknown = { ...structuredClone(data), sneaky: 1 };
    assert.equal((await put(unknown)).statusCode, 422);

    const gal = await call(content, { url: '/api/content?name=gallery', headers: authed() });
    const g = structuredClone(gal.json.data);
    g.images[0].src = 'assets/img/../../content/site.json';
    r = await call(content, { method: 'PUT', url: '/api/content?name=gallery', headers: authed(), body: { data: g, head: gal.json.head } });
    assert.equal(r.statusCode, 422);

    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'content/concerts.json'), 'utf8')).concerts[0].date, data.concerts[0].date);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('a valid save writes the file; a stale head is a friendly conflict', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const get = await call(content, { url: '/api/content?name=biography', headers: authed() });
    const data = structuredClone(get.json.data);
    data.subheading = 'Edited in a test';
    let r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: authed(), body: { data, head: get.json.head } });
    assert.equal(r.statusCode, 200, r.body);
    assert.match(fs.readFileSync(path.join(root, 'content/biography.json'), 'utf8'), /Edited in a test/);
    r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: authed(), body: { data, head: get.json.head } });
    assert.equal(r.statusCode, 409);
    assert.match(r.json.message, /Someone else saved/);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('upload accepts real images only and picks its own safe name', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
    let r = await call(upload, { method: 'POST', url: '/api/upload?name=../../etc/Passwd%20Photo.JPG', headers: authed(), body: jpg });
    assert.equal(r.statusCode, 200, r.body);
    assert.match(r.json.path, /^assets\/img\/uploads\/[a-z0-9-]+\.jpg$/);
    assert.ok(fs.existsSync(path.join(root, r.json.path)));
    r = await call(upload, { method: 'POST', url: '/api/upload?name=a.jpg', headers: authed(), body: Buffer.from('<svg onload=alert(1)>'.padEnd(40)) });
    assert.equal(r.statusCode, 415);
    r = await call(upload, { method: 'POST', url: '/api/upload?name=a.jpg', headers: authed(), body: Buffer.alloc(4 * 1024 * 1024 + 1, 0xff) });
    assert.equal(r.statusCode, 413);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('sniff and safeName', () => {
  assert.equal(sniff(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(8)])), 'png');
  assert.equal(sniff(Buffer.from('RIFF\0\0\0\0WEBPVP8 ')), 'webp');
  assert.equal(sniff(Buffer.from('GIF89a......')), null);
  assert.match(safeName('../../x/Ünï côde.PNG', 'png'), /^[a-z0-9-]+-[0-9a-f]{8}\.png$/);
});

test('after 8 wrong passwords from one address the login pauses, even for the right password', async () => {
  const restore = setEnv(base);
  try {
    fails.clear();
    const h = { ...CSRF, 'x-forwarded-for': '203.0.113.9' };
    for (let i = 0; i < 8; i++) assert.equal((await call(login, { method: 'POST', headers: h, body: { password: 'nope' } })).statusCode, 401);
    const r = await call(login, { method: 'POST', headers: h, body: { password: 'pw-test' } });
    assert.equal(r.statusCode, 429);
    const other = await call(login, { method: 'POST', headers: { ...CSRF, 'x-forwarded-for': '198.51.100.1' }, body: { password: 'pw-test' } });
    assert.equal(other.statusCode, 200);
  } finally { fails.clear(); restore(); }
});

test('finding 1: Recordings with https:// cover addresses can be published unchanged', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const get = await call(content, { url: '/api/content?name=recordings', headers: authed() });
    assert.ok(get.json.data.orchestral.some((x) => /^https:\/\//.test(x.cover)));
    const r = await call(content, { method: 'PUT', url: '/api/content?name=recordings', headers: authed(), body: { data: get.json.data, head: get.json.head } });
    assert.equal(r.statusCode, 200, r.body);
    assert.equal(r.json.unchanged, true);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('finding 1: remote covers still refuse path tricks and other schemes', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const get = await call(content, { url: '/api/content?name=recordings', headers: authed() });
    for (const bad of ['//evil.example/x.jpg', 'http://evil.example/x.jpg', 'javascript:alert(1)', 'data:image/png;base64,AAAA',
      'assets/img/../../content/site.json', 'assets/img/a\\b.jpg', 'https:\\\\evil.example\\x.jpg', 'https://exa mple.com/x.jpg', 'https://evil.example/\u0000.jpg']) {
      const d = structuredClone(get.json.data);
      d.orchestral[0].cover = bad;
      const r = await call(content, { method: 'PUT', url: '/api/content?name=recordings', headers: authed(), body: { data: d, head: get.json.head } });
      assert.equal(r.statusCode, 422, `${JSON.stringify(bad)} -> ${r.statusCode}`);
    }
    // A plain path is still checked as a path on a field that only takes local images.
    const site = await call(content, { url: '/api/content?name=site', headers: authed() });
    const s = structuredClone(site.json.data);
    s.hero.image = 'https://image-cdn-fa.spotifycdn.com/image/x';
    const r = await call(content, { method: 'PUT', url: '/api/content?name=site', headers: authed(), body: { data: s, head: site.json.head } });
    assert.equal(r.statusCode, 422);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});
