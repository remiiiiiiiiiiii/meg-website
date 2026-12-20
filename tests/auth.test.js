import test from 'node:test';
import assert from 'node:assert/strict';
import { signSession, verifySession, passwordMatches, sessionCookie, clearCookie, parseCookies, SESSION_SECONDS } from '../api/_lib/auth.js';

const env = { ADMIN_PASSWORD: 'correct horse', ADMIN_SECRET: 'secret-one' };

test('a signed cookie verifies', () => {
  assert.equal(verifySession(signSession(env), env), true);
});

test('a cookie expires after 30 days', () => {
  const t0 = Date.UTC(2026, 0, 1);
  const c = signSession(env, t0);
  assert.equal(verifySession(c, env, t0 + (SESSION_SECONDS - 5) * 1000), true);
  assert.equal(verifySession(c, env, t0 + (SESSION_SECONDS + 5) * 1000), false);
});

test('a tampered cookie, a different secret and junk are refused', () => {
  const c = signSession(env);
  const [v, exp, mac] = c.split('.');
  assert.equal(verifySession(`${v}.${Number(exp) + 99999}.${mac}`, env), false);
  assert.equal(verifySession(c, { ...env, ADMIN_SECRET: 'secret-two' }), false);
  for (const junk of ['', 'abc', 'v1.1.2', undefined, null, 'v1.99999999999.' + 'z'.repeat(64)]) assert.equal(verifySession(junk, env), false);
});

test('without ADMIN_SECRET the secret comes from the password', () => {
  const e = { ADMIN_PASSWORD: 'pw' };
  const c = signSession(e);
  assert.equal(verifySession(c, e), true);
  assert.equal(verifySession(c, { ADMIN_PASSWORD: 'other' }), false);
});

test('password check is exact', () => {
  assert.equal(passwordMatches('correct horse', env), true);
  assert.equal(passwordMatches('Correct horse', env), false);
  assert.equal(passwordMatches('', env), false);
  assert.equal(passwordMatches(undefined, env), false);
  assert.equal(passwordMatches('x', {}), false);
});

test('cookie flags: HttpOnly, Secure, SameSite=Strict, 30 days', () => {
  const c = sessionCookie(env);
  assert.match(c, /; HttpOnly/);
  assert.match(c, /; Secure/);
  assert.match(c, /; SameSite=Strict/);
  assert.match(c, new RegExp(`Max-Age=${SESSION_SECONDS}`));
  assert.match(clearCookie(env), /Max-Age=0/);
  assert.doesNotMatch(sessionCookie({ ...env, ADMIN_COOKIE_SECURE: '0' }), /Secure/);
});

test('parseCookies reads a header', () => {
  assert.deepEqual(parseCookies('a=1; meg_admin=xyz; b=2'), { a: '1', meg_admin: 'xyz', b: '2' });
});

test('finding 10: device cookies verify, and refuse tampering or another secret', async () => {
  const { signDevice, verifyDevice } = await import('../api/_lib/auth.js');
  const d = signDevice(env, 'c'.repeat(24));
  assert.equal(verifyDevice(d, env), 'c'.repeat(24));
  assert.equal(verifyDevice(d.replace(/c/, 'd'), env), null);
  assert.equal(verifyDevice(d, { ...env, ADMIN_SECRET: 'other' }), null);
  // A session cookie is not a device cookie and the other way round.
  assert.equal(verifyDevice(signSession(env), env), null);
  assert.equal(verifySession(d, env), false);
});
