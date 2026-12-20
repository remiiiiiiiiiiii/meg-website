import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import login, { fails, noteFail, MAX_ENTRIES, HARD_MAX } from '../api/login.js';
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
    const session = [].concat(r.headers['set-cookie']).find((c) => c.startsWith('meg_admin='));
    assert.match(session, /HttpOnly; Secure; SameSite=Strict/);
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
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64), Buffer.from([0xff, 0xd9])]);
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

// ---- finding 8: validation gaps -------------------------------------------------------------

async function section(root, name) {
  const get = await call(content, { url: `/api/content?name=${name}`, headers: authed() });
  let head = get.json.head;
  const put = async (d) => {
    const r = await call(content, { method: 'PUT', url: `/api/content?name=${name}`, headers: authed(), body: { data: d, head } });
    if (r.statusCode === 200) head = r.json.head;
    return r;
  };
  return { data: get.json.data, put };
}

test('finding 8: dates and times must exist on the calendar and the clock', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const { data, put } = await section(root, 'concerts');
    for (const [date, ok] of [['2026-02-30', false], ['2027-02-29', false], ['2026-04-31', false], ['2026-00-10', false], ['2026-13-45', false], ['2028-02-29', true], ['2026-12-31', true]]) {
      const d = structuredClone(data);
      d.concerts[0].date = date;
      const r = await put(d);
      assert.equal(r.statusCode, ok ? 200 : 422, `${date}: ${r.body}`);
      if (!ok) assert.match(r.json.problems.join('\n'), /concerts\[0\]\.date: must be a real date/);
    }
    for (const [time, ok] of [['25:99 pm', false], ['13:00 pm', false], ['0:30 am', false], ['7:60 pm', false], ['19:30', false], ['12:00 am', true], ['7:05 pm', true]]) {
      const d = structuredClone(data);
      d.concerts[0].time = time;
      const r = await put(d);
      assert.equal(r.statusCode, ok ? 200 : 422, `${time}: ${r.body}`);
    }
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('finding 8: spaces alone do not answer a required field, and text has a length limit', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const { data, put } = await section(root, 'concerts');
    let d = structuredClone(data);
    d.concerts[0].title = '   ';
    let r = await put(d);
    assert.equal(r.statusCode, 422);
    assert.match(r.json.problems.join('\n'), /concerts\[0\]\.title: needs an answer/);
    d = structuredClone(data);
    d.concerts[0].title = 'x'.repeat(200000);
    r = await put(d);
    assert.equal(r.statusCode, 422);
    assert.match(r.json.problems.join('\n'), /too long \(200000 characters, at most 500\)/);
    const bio = await section(root, 'biography');
    d = structuredClone(bio.data);
    d.body = 'Long story. '.repeat(1500);
    assert.equal((await bio.put(d)).statusCode, 200, 'about 18,000 characters of Markdown is fine');
    d.body = 'x'.repeat(20001);
    assert.equal((await bio.put(d)).statusCode, 422);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('finding 8: a new photo, video or audio path must point at a real file', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const home = await section(root, 'home');
    let d = structuredClone(home.data);
    d.listen_video = 'assets/video/does-not-exist.mp4';
    let r = await home.put(d);
    assert.equal(r.statusCode, 422);
    assert.match(r.json.problems[0], /^home\.listen_video: there is no file called assets\/video\/does-not-exist\.mp4 on the site/);
    const site = await section(root, 'site');
    d = structuredClone(site.data);
    d.hero.image = 'assets/img/missing-hero.jpg';
    r = await site.put(d);
    assert.equal(r.statusCode, 422);
    assert.match(r.json.problems[0], /^site\.hero\.image: there is no file/);
    // Once the file is there, the same path is accepted.
    fs.mkdirSync(path.join(root, 'assets/img'), { recursive: true });
    fs.writeFileSync(path.join(root, 'assets/img/missing-hero.jpg'), 'x');
    assert.equal((await site.put(d)).statusCode, 200);
    // Paths that were already saved stay allowed (audio clips listed before their files arrive).
    const rec = await section(root, 'recordings');
    d = structuredClone(rec.data);
    d.audio_heading = 'Selected recordings, edited';
    assert.equal((await rec.put(d)).statusCode, 200);
    d = structuredClone(rec.data);
    d.audio[0].file = 'assets/audio/typo.mp3';
    assert.equal((await rec.put(d)).statusCode, 422);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('finding 8: links must be addresses or real pages; subjects cannot repeat', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const { data, put } = await section(root, 'concerts');
    for (const [url, ok] of [['/schedule', false], ['schedule', false], ['schedule.html', true], ['contact.html#form', true],
      ['HTTP://EXAMPLE.COM', true], ['https://www.hkphil.org/x?y=1', true], ['mailto:megan@example.com', true], ['#', true],
      ['javascript:alert(1)', false], ['data:text/html,x', false], ['//evil.example', false], ['nope.html', false], ['https://', false]]) {
      const d = structuredClone(data);
      d.concerts[0].url = url;
      const r = await put(d);
      assert.equal(r.statusCode, ok ? 200 : 422, `${url}: ${r.body}`);
    }
    let d = structuredClone(data);
    d.intro = 'See [the schedule](/schedule)';
    assert.equal((await put(d)).statusCode, 422, 'Markdown links follow the same rule');
    const c = await section(root, 'contact');
    d = structuredClone(c.data);
    d.subjects = [...d.subjects, ` ${d.subjects[0].toUpperCase()} `];
    const r = await c.put(d);
    assert.equal(r.statusCode, 422);
    assert.match(r.json.problems.join('\n'), /is in the list twice/);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('finding 8: a photo must be whole, not only start like one', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const garbage = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 0x41)]);
    let r = await call(upload, { method: 'POST', url: '/api/upload?name=a.jpg', headers: authed(), body: garbage });
    assert.equal(r.statusCode, 415);
    const png = fs.readFileSync(path.join(process.cwd(), 'assets/img/favicon.png'));
    r = await call(upload, { method: 'POST', url: '/api/upload?name=a.png', headers: authed(), body: png });
    assert.equal(r.statusCode, 200, r.body);
    const webp = fs.readFileSync(path.join(process.cwd(), 'assets/img/silver-skies-cover.webp'));
    r = await call(upload, { method: 'POST', url: '/api/upload?name=a.webp', headers: authed(), body: webp });
    assert.equal(r.statusCode, 200, r.body);
    r = await call(upload, { method: 'POST', url: '/api/upload?name=a.webp', headers: authed(), body: webp.subarray(0, webp.length - 10) });
    assert.equal(r.statusCode, 415);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('finding 14: GET /api/login answers 200 either way, so a signed-out first load logs no error', async () => {
  const restore = setEnv(base);
  try {
    let r = await call(login, { method: 'GET', url: '/api/login' });
    assert.equal(r.statusCode, 200);
    assert.deepEqual(r.json, { signedIn: false });
    r = await call(login, { method: 'GET', url: '/api/login', headers: { cookie: sessionCookie(base).split(';')[0] } });
    assert.deepEqual(r.json, { signedIn: true });
  } finally { restore(); }
});

test('review 2: a save answers with its commit date, which the dev server version.json repeats', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const { data, put } = await section(root, 'biography');
    const before = Date.now();
    const r = await put({ ...data, subheading: 'Timed' });
    assert.equal(r.statusCode, 200, r.body);
    assert.ok(Date.parse(r.json.committed) >= before - 1000 && Date.parse(r.json.committed) <= Date.now() + 1000);
    assert.equal(r.json.at, undefined);
    assert.deepEqual(globalThis.__megLastCommit, { sha: r.json.commit, committed: r.json.committed });
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});

test('finding 10: a browser that signed in before keeps its own counter, so others on the same address cannot lock it out', async () => {
  const restore = setEnv(base);
  try {
    fails.clear();
    const ip = { ...CSRF, 'x-forwarded-for': '203.0.113.50' };
    // Megan signs in once on her phone and gets the device cookie.
    let r = await call(login, { method: 'POST', headers: ip, body: { password: 'pw-test' } });
    const device = [].concat(r.headers['set-cookie']).find((c) => c.startsWith('meg_device='));
    assert.match(device, /^meg_device=d1\.[0-9a-f]{24}\.[0-9a-f]{64}; Path=\/api\/login; HttpOnly; Secure; SameSite=Strict; Max-Age=31536000$/);
    const mine = { ...ip, cookie: device.split(';')[0] };
    // Someone else on the same Wi-Fi guesses 8 times.
    for (let i = 0; i < 8; i++) assert.equal((await call(login, { method: 'POST', headers: ip, body: { password: 'guess' } })).statusCode, 401);
    assert.equal((await call(login, { method: 'POST', headers: ip, body: { password: 'pw-test' } })).statusCode, 429, 'the address is still locked');
    r = await call(login, { method: 'POST', headers: mine, body: { password: 'pw-test' } });
    assert.equal(r.statusCode, 200, 'Megan still gets in');
    // A forged or edited device cookie counts as the address.
    const forged = { ...ip, cookie: 'meg_device=d1.' + 'a'.repeat(24) + '.' + 'b'.repeat(64) };
    assert.equal((await call(login, { method: 'POST', headers: forged, body: { password: 'pw-test' } })).statusCode, 429);
    // Wrong tries with the device cookie are limited too, from any address.
    fails.clear();
    for (let i = 0; i < 8; i++) assert.equal((await call(login, { method: 'POST', headers: mine, body: { password: 'guess' } })).statusCode, 401);
    const elsewhere = { ...CSRF, 'x-forwarded-for': '198.51.100.7', cookie: mine.cookie };
    assert.equal((await call(login, { method: 'POST', headers: elsewhere, body: { password: 'pw-test' } })).statusCode, 429);
  } finally { fails.clear(); restore(); }
});

// ---- review 4 ------------------------------------------------------------------------------

test('review 4: wrong passwords from many addresses never reset a lockout that is still running', async () => {
  const restore = setEnv(base);
  try {
    fails.clear();
    const locked = { ...CSRF, 'x-forwarded-for': '203.0.113.77' };
    for (let i = 0; i < 8; i++) assert.equal((await call(login, { method: 'POST', headers: locked, body: { password: 'nope' } })).statusCode, 401);
    // One wrong try each from far more addresses than the map keeps.
    const now = Date.now();
    for (let i = 0; i < MAX_ENTRIES * 3; i++) noteFail(`ip:10.0.${i >> 8}.${i & 255}`, now);
    assert.ok(fails.size <= MAX_ENTRIES + 1, `the map stays small (${fails.size})`);
    assert.equal((await call(login, { method: 'POST', headers: locked, body: { password: 'pw-test' } })).statusCode, 429, 'still locked');
    // Entries whose 15 minutes are over are the first to go.
    fails.clear();
    noteFail('ip:old', now - 16 * 60 * 1000);
    for (let i = 0; i < 8; i++) noteFail('ip:locked', now);
    for (let i = 0; i < MAX_ENTRIES; i++) noteFail(`ip:new${i}`, now);
    assert.equal(fails.has('ip:old'), false);
    assert.equal(fails.get('ip:locked').count, 8);
    // Even thousands of locked addresses leave the map bounded.
    fails.clear();
    for (let i = 0; i < HARD_MAX + 50; i++) { const e = { since: now, count: 8 }; fails.set(`ip:x${i}`, e); }
    noteFail('ip:one-more', now);
    assert.ok(fails.size <= HARD_MAX, `bounded (${fails.size})`);
    assert.equal(fails.get('ip:one-more').count, 1);
  } finally { fails.clear(); restore(); }
});

test('review 4: an image path past the first 200 uploads does not count as brought by the save', async () => {
  const root = tempRoot();
  const restore = setEnv({ ...base, CONTENT_BACKEND: 'fs', CONTENT_ROOT: root });
  try {
    const get = await call(content, { url: '/api/content?name=biography', headers: authed() });
    const photo = 'assets/img/uploads/never-uploaded-12345678.jpg';
    const data = { ...get.json.data, portrait: photo };
    const filler = Array.from({ length: 200 }, (_, i) => ({ path: `assets/img/uploads/filler-${i}.jpg`, blob: null }));
    const put = (uploads) => call(content, { method: 'PUT', url: '/api/content?name=biography', headers: authed(), body: { data, head: get.json.head, uploads } });
    let r = await put([...filler, { path: photo, blob: null }]);
    assert.equal(r.statusCode, 422, r.body);
    assert.match(r.json.problems.join('\n'), /biography\.portrait/);
    assert.equal(fs.existsSync(path.join(root, photo)), false);
    // The same path among the first 200 is checked and counts (the fs backend wrote nothing for it either,
    // so this only shows the path is accepted from the checked list).
    r = await put([{ path: photo, blob: null }, ...filler.slice(1)]);
    assert.notEqual(r.statusCode, 422, r.body);
  } finally { restore(); fs.rmSync(root, { recursive: true, force: true }); }
});
