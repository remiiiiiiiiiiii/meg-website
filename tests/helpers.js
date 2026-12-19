import { Readable } from 'node:stream';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function mockReq({ method = 'GET', url = '/', headers = {}, body } = {}) {
  const chunks = body === undefined ? [] : [Buffer.isBuffer(body) ? body : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))];
  const req = Readable.from(chunks);
  req.method = method;
  req.url = url;
  req.headers = { host: 'meg.test', ...headers };
  return req;
}

export function mockRes() {
  const res = { statusCode: 200, headers: {}, body: '', ended: false };
  res.setHeader = (k, v) => { res.headers[k.toLowerCase()] = v; };
  res.end = (t) => { res.body = t || ''; res.ended = true; };
  Object.defineProperty(res, 'json', { get: () => JSON.parse(res.body) });
  return res;
}

export const CSRF = { 'x-requested-with': 'meg-admin' };

// A throwaway copy of content/ so write tests never touch the real files.
export function tempRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meg-admin-'));
  fs.cpSync(path.join(repo, 'content'), path.join(dir, 'content'), { recursive: true });
  return dir;
}

export function setEnv(vars) {
  const before = {};
  for (const k of ['ADMIN_PASSWORD', 'ADMIN_SECRET', 'GITHUB_TOKEN', 'GITHUB_REPO', 'GITHUB_BRANCH', 'CONTENT_BACKEND', 'CONTENT_ROOT', 'ADMIN_LOGIN_DELAY_MS', 'ADMIN_COOKIE_SECURE']) {
    before[k] = process.env[k];
    delete process.env[k];
  }
  Object.assign(process.env, vars);
  return () => {
    for (const [k, v] of Object.entries(before)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  };
}

export async function call(handler, opts) {
  const req = mockReq(opts);
  const res = mockRes();
  await handler(req, res);
  return res;
}
