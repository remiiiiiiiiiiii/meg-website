import test from 'node:test';
import assert from 'node:assert/strict';
import content from '../api/content.js';
import upload from '../api/upload.js';
import { sessionCookie } from '../api/_lib/auth.js';
import { call, setEnv, CSRF, repo } from './helpers.js';
import fs from 'node:fs';
import path from 'node:path';

const env = { ADMIN_PASSWORD: 'pw', ADMIN_SECRET: 's', GITHUB_TOKEN: 'FAKE_TEST_TOKEN_123', GITHUB_REPO: 'owner/site', GITHUB_BRANCH: 'main' };
const headers = () => ({ ...CSRF, cookie: sessionCookie(env).split(';')[0] });
const bioText = fs.readFileSync(path.join(repo, 'content/biography.json'), 'utf8');
const bio = JSON.parse(bioText);

// A fake GitHub. `files` maps "ref:path" to text; every call is recorded.
function fakeGithub({ head = 'a'.repeat(40), moveTo, files = {}, patchStatus = 200 } = {}) {
  const calls = [];
  let current = head;
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(url);
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ method: init.method, path: u.pathname, search: u.search, body, auth: init.headers.Authorization });
    const json = (o, status = 200) => ({ ok: status < 300, status, json: async () => o, text: async () => JSON.stringify(o) });
    const p = u.pathname.replace('/repos/owner/site', '');
    if (p === '/git/ref/heads/main') { const sha = current; if (moveTo && calls.filter((c) => c.path.endsWith('/heads/main')).length >= 1) current = moveTo; return json({ object: { sha } }); }
    if (p.startsWith('/contents/') && !String(init.headers.Accept).includes('raw')) {
      // A folder listing, answered from the real repo so existing asset paths are found.
      const dir = decodeURIComponent(p.slice('/contents/'.length));
      const full = path.join(repo, dir);
      if (!fs.existsSync(full)) return json({ message: 'Not Found' }, 404);
      return json(fs.readdirSync(full).map((n) => ({ name: n, path: `${dir}/${n}`, type: 'file' })));
    }
    if (p.startsWith('/contents/')) {
      const ref = u.searchParams.get('ref');
      const text = files[`${ref}:${p.slice('/contents/'.length)}`] ?? bioText;
      return { ok: true, status: 200, text: async () => text };
    }
    if (p.startsWith('/git/commits/') && init.method === 'GET') return json({ tree: { sha: 't'.repeat(40) } });
    if (p === '/git/trees') return json({ sha: 'n'.repeat(40) });
    if (p === '/git/commits') return json({ sha: 'c'.repeat(40), committer: { date: '2026-12-21T02:10:05Z' } });
    if (p === '/git/blobs') return json({ sha: 'b'.repeat(40) });
    if (p === '/git/refs/heads/main') return json({}, patchStatus);
    return json({}, 404);
  };
  return calls;
}

test('a save is one commit: tree with the JSON and the images, commit, ref update', async () => {
  const restore = setEnv(env);
  try {
    const calls = fakeGithub();
    const data = { ...bio, subheading: 'New line' };
    data.portrait = 'assets/img/uploads/new-portrait-12345678.jpg';
    const r = await call(content, {
      method: 'PUT', url: '/api/content?name=biography', headers: headers(),
      body: { data, head: 'a'.repeat(40), uploads: [{ path: 'assets/img/uploads/new-portrait-12345678.jpg', blob: 'b'.repeat(40) }, { path: 'assets/img/uploads/unused-aaaaaaaa.jpg', blob: 'd'.repeat(40) }] },
    });
    assert.equal(r.statusCode, 200, r.body);
    assert.equal(r.json.commit, 'c'.repeat(40));
    assert.equal(r.json.committed, '2026-12-21T02:10:05Z', 'review 2: the commit date GitHub gave the new commit');
    const tree = calls.find((c) => c.path.endsWith('/git/trees'));
    assert.equal(tree.body.base_tree, 't'.repeat(40));
    assert.deepEqual(tree.body.tree.map((e) => e.path), ['content/biography.json', 'assets/img/uploads/new-portrait-12345678.jpg']);
    assert.match(tree.body.tree[0].content, /New line/);
    assert.ok(tree.body.tree[0].content.endsWith('}\n'));
    assert.equal(tree.body.tree[1].sha, 'b'.repeat(40));
    const commit = calls.find((c) => c.path.endsWith('/git/commits') && c.method === 'POST');
    assert.deepEqual(commit.body.parents, ['a'.repeat(40)]);
    assert.equal(commit.body.tree, 'n'.repeat(40));
    const ref = calls.find((c) => c.method === 'PATCH');
    assert.deepEqual(ref.body, { sha: 'c'.repeat(40), force: false });
    assert.ok(calls.every((c) => c.auth === `Bearer ${env.GITHUB_TOKEN}`));
    assert.equal(calls.filter((c) => c.method !== 'GET').length, 3);
  } finally { restore(); }
});

test('the branch moved and this section changed: friendly conflict, nothing committed', async () => {
  const restore = setEnv(env);
  try {
    const calls = fakeGithub({ head: 'f'.repeat(40), files: { [`${'a'.repeat(40)}:content/biography.json`]: bioText, [`${'f'.repeat(40)}:content/biography.json`]: bioText.replace('Megan', 'Meg') } });
    const r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: headers(), body: { data: { ...bio, subheading: 'x' }, head: 'a'.repeat(40) } });
    assert.equal(r.statusCode, 409);
    assert.match(r.json.message, /Someone else saved this section/);
    assert.equal(calls.filter((c) => c.method !== 'GET').length, 0);
  } finally { restore(); }
});

test('the branch moved but this section did not change: the save goes through on the new head', async () => {
  const restore = setEnv(env);
  try {
    const calls = fakeGithub({ head: 'f'.repeat(40) });
    const r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: headers(), body: { data: { ...bio, subheading: 'x' }, head: 'a'.repeat(40) } });
    assert.equal(r.statusCode, 200, r.body);
    assert.deepEqual(calls.find((c) => c.path.endsWith('/git/commits') && c.method === 'POST').body.parents, ['f'.repeat(40)]);
  } finally { restore(); }
});

test('a ref update that GitHub refuses (moved between steps) is a conflict too', async () => {
  const restore = setEnv(env);
  try {
    fakeGithub({ patchStatus: 422 });
    const r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: headers(), body: { data: { ...bio, subheading: 'x' }, head: 'a'.repeat(40) } });
    assert.equal(r.statusCode, 409);
  } finally { restore(); }
});

test('saving without changes makes no commit', async () => {
  const restore = setEnv(env);
  try {
    const calls = fakeGithub();
    const r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: headers(), body: { data: bio, head: 'a'.repeat(40) } });
    assert.equal(r.statusCode, 200);
    assert.equal(r.json.unchanged, true);
    assert.equal(calls.filter((c) => c.method !== 'GET').length, 0);
  } finally { restore(); }
});

test('upload makes a blob and returns its id', async () => {
  const restore = setEnv(env);
  try {
    const calls = fakeGithub();
    const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64), Buffer.from([0xff, 0xd9])]);
    const r = await call(upload, { method: 'POST', url: '/api/upload?name=a.jpg', headers: headers(), body: jpg });
    assert.equal(r.statusCode, 200, r.body);
    assert.equal(r.json.blob, 'b'.repeat(40));
    const blob = calls.find((c) => c.path.endsWith('/git/blobs'));
    assert.equal(blob.body.encoding, 'base64');
    assert.equal(Buffer.from(blob.body.content, 'base64').length, jpg.length);
  } finally { restore(); }
});

test('missing settings give plain sentences, and errors never contain the token', async () => {
  let restore = setEnv({ ...env, GITHUB_TOKEN: '' });
  try {
    delete process.env.GITHUB_TOKEN;
    const r = await call(content, { url: '/api/content?name=biography', headers: headers() });
    assert.equal(r.statusCode, 503);
    assert.match(r.json.message, /isn't connected to GitHub yet\. Ask Rémi to add GITHUB_TOKEN in Vercel\./);
    const list = await call(content, { url: '/api/content', headers: headers() });
    assert.match(list.json.problem, /GITHUB_TOKEN/);
  } finally { restore(); }
  restore = setEnv(env);
  try {
    globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ message: `Bad credentials ${env.GITHUB_TOKEN}` }), text: async () => '' });
    const r = await call(content, { url: '/api/content?name=biography', headers: headers() });
    assert.equal(r.statusCode, 502);
    assert.ok(!r.body.includes(env.GITHUB_TOKEN) && !/stack|at .*\.js/.test(r.body));
    assert.match(r.json.message, /new GITHUB_TOKEN/);
    globalThis.fetch = async () => { throw new Error(`boom ${env.GITHUB_TOKEN}`); };
    const r2 = await call(content, { url: '/api/content?name=biography', headers: headers() });
    assert.ok(!r2.body.includes(env.GITHUB_TOKEN));
  } finally { restore(); }
});

test('finding 8: a new file path is checked against the branch, one listing per folder', async () => {
  const restore = setEnv(env);
  try {
    const calls = fakeGithub();
    let r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: headers(), body: { data: { ...bio, portrait: 'assets/img/missing-portrait.jpg' }, head: 'a'.repeat(40) } });
    assert.equal(r.statusCode, 422, r.body);
    assert.match(r.json.problems[0], /^biography\.portrait: there is no file called assets\/img\/missing-portrait\.jpg/);
    assert.equal(calls.filter((c) => c.method !== 'GET').length, 0);
    r = await call(content, { method: 'PUT', url: '/api/content?name=biography', headers: headers(), body: { data: { ...bio, portrait: 'assets/img/portrait.jpg' }, head: 'a'.repeat(40) } });
    assert.equal(r.statusCode, 200, r.body);
    const listings = calls.filter((c) => c.path.endsWith('/contents/assets/img'));
    assert.equal(listings.length, 2);
    assert.equal(new URL('http://x' + listings[0].search).searchParams.get('ref'), 'main');
  } finally { restore(); }
});
