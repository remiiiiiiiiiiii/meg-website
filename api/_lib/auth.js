// Password check and signed session cookie for the admin.
import crypto from 'node:crypto';
import { ApiError } from './http.js';

export const COOKIE_NAME = 'meg_admin';
// A sign-in lasts at most 7 days, and ends sooner after 24 hours without using the editor.
// Both limits are inside the signed cookie, so no database is needed. Nothing on the server can cancel
// one cookie early: changing ADMIN_SECRET in Vercel (and redeploying) signs every browser out at once.
export const SESSION_SECONDS = 7 * 24 * 60 * 60;
export const IDLE_SECONDS = 24 * 60 * 60;
const REFRESH_AFTER_SECONDS = 10 * 60; // re-sign the idle limit at most every 10 minutes of activity

function sha256(s) {
  return crypto.createHash('sha256').update(s).digest();
}

export function secretKey(env = process.env) {
  if (!env.ADMIN_PASSWORD && !env.ADMIN_SECRET) return null;
  return env.ADMIN_SECRET ? Buffer.from(env.ADMIN_SECRET) : sha256('meg-admin-session:' + env.ADMIN_PASSWORD);
}

export function requirePasswordConfigured(env = process.env) {
  if (!env.ADMIN_PASSWORD) {
    throw new ApiError(503, 'not_configured', "The admin isn't set up yet. Ask Rémi to add ADMIN_PASSWORD in Vercel.");
  }
}

export function passwordMatches(given, env = process.env) {
  const a = sha256(String(given ?? ''));
  const b = sha256(String(env.ADMIN_PASSWORD ?? ''));
  return crypto.timingSafeEqual(a, b) && Boolean(env.ADMIN_PASSWORD);
}

function mac(key, payload) {
  return crypto.createHmac('sha256', key).update(payload).digest('hex');
}

// Cookie value: v2.<signed in at>.<idle limit>.<hmac of "v2.<signed in at>.<idle limit>">, unix seconds.
// Valid while now < idle limit and now < signed in at + 7 days. Older v1 cookies (30 days) are refused.
function sessionValue(key, issued, idle) {
  const payload = `v2.${issued}.${idle}`;
  return `${payload}.${mac(key, payload)}`;
}

export function signSession(env = process.env, now = Date.now(), issued = Math.floor(now / 1000)) {
  const t = Math.floor(now / 1000);
  return sessionValue(secretKey(env), issued, Math.min(t + IDLE_SECONDS, issued + SESSION_SECONDS));
}

// The cookie's times when it is valid, otherwise null.
export function readSession(value, env = process.env, now = Date.now()) {
  const key = secretKey(env);
  if (!key || typeof value !== 'string') return null;
  const parts = value.split('.');
  if (parts.length !== 4 || parts[0] !== 'v2' || !/^\d{1,12}$/.test(parts[1]) || !/^\d{1,12}$/.test(parts[2]) || !/^[0-9a-f]{64}$/.test(parts[3])) return null;
  const expected = Buffer.from(mac(key, `v2.${parts[1]}.${parts[2]}`));
  const given = Buffer.from(parts[3]);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  const issued = Number(parts[1]);
  const idle = Number(parts[2]);
  const t = now / 1000;
  if (t >= idle || t >= issued + SESSION_SECONDS || issued > t + 60) return null;
  return { issued, idle };
}

export function verifySession(value, env = process.env, now = Date.now()) {
  return readSession(value, env, now) !== null;
}

// A "known device" cookie, set when a browser signs in. It grants nothing by itself: it only gives that
// browser its own wrong-password counter, so someone guessing from the same Wi-Fi cannot lock Megan out.
// Value: d1.<random id>.<hmac of "device:d1.<id>">
export const DEVICE_COOKIE = 'meg_device';
export const DEVICE_SECONDS = 365 * 24 * 60 * 60;

export function signDevice(env = process.env, id = crypto.randomBytes(12).toString('hex')) {
  const payload = `d1.${id}`;
  return `${payload}.${mac(secretKey(env), `device:${payload}`)}`;
}

export function verifyDevice(value, env = process.env) {
  const key = secretKey(env);
  if (!key || typeof value !== 'string') return null;
  const m = /^d1\.([0-9a-f]{24})\.([0-9a-f]{64})$/.exec(value);
  if (!m) return null;
  const expected = Buffer.from(mac(key, `device:d1.${m[1]}`));
  const given = Buffer.from(m[2]);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given) ? m[1] : null;
}

export function deviceCookie(env = process.env, existing = null) {
  const value = existing && verifyDevice(existing, env) ? existing : signDevice(env);
  const secure = env.ADMIN_COOKIE_SECURE === '0' ? '' : '; Secure';
  return `${DEVICE_COOKIE}=${value}; Path=/api/login; HttpOnly${secure}; SameSite=Strict; Max-Age=${DEVICE_SECONDS}`;
}

export function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

function flags(env, maxAge) {
  const secure = env.ADMIN_COOKIE_SECURE === '0' ? '' : '; Secure';
  return `Path=/; HttpOnly${secure}; SameSite=Strict; Max-Age=${maxAge}`;
}

export function sessionCookie(env = process.env, now = Date.now(), issued = Math.floor(now / 1000)) {
  const left = Math.max(0, issued + SESSION_SECONDS - Math.floor(now / 1000));
  return `${COOKIE_NAME}=${signSession(env, now, issued)}; ${flags(env, left)}`;
}

export function clearCookie(env = process.env) {
  return `${COOKIE_NAME}=; ${flags(env, 0)}`;
}

export function isSignedIn(req, env = process.env) {
  return Boolean(env.ADMIN_PASSWORD) && verifySession(parseCookies(req.headers.cookie)[COOKIE_NAME], env);
}

// Refuses the request unless the browser is signed in. With `res`, also moves the idle limit on
// (a fresh cookie with the same sign-in time), so using the editor keeps her signed in up to 7 days.
export function requireAuth(req, env = process.env, res = null, now = Date.now()) {
  requirePasswordConfigured(env);
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  const s = readSession(token, env, now);
  if (!s) {
    throw new ApiError(401, 'login', 'Please sign in.');
  }
  if (res && s.idle - Math.floor(now / 1000) < IDLE_SECONDS - REFRESH_AFTER_SECONDS && s.idle < s.issued + SESSION_SECONDS) {
    res.setHeader('Set-Cookie', sessionCookie(env, now, s.issued));
  }
}
