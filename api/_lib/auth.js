// Password check and signed session cookie for the admin.
import crypto from 'node:crypto';
import { ApiError } from './http.js';

export const COOKIE_NAME = 'meg_admin';
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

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

// Cookie value: v1.<expiry as unix seconds>.<hmac of "v1.<expiry>">
export function signSession(env = process.env, now = Date.now()) {
  const key = secretKey(env);
  const exp = Math.floor(now / 1000) + SESSION_SECONDS;
  const payload = `v1.${exp}`;
  return `${payload}.${mac(key, payload)}`;
}

export function verifySession(value, env = process.env, now = Date.now()) {
  const key = secretKey(env);
  if (!key || typeof value !== 'string') return false;
  const parts = value.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1' || !/^\d{1,12}$/.test(parts[1]) || !/^[0-9a-f]{64}$/.test(parts[2])) return false;
  const expected = Buffer.from(mac(key, `v1.${parts[1]}`));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return false;
  return Number(parts[1]) * 1000 > now;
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

export function sessionCookie(env = process.env, now = Date.now()) {
  return `${COOKIE_NAME}=${signSession(env, now)}; ${flags(env, SESSION_SECONDS)}`;
}

export function clearCookie(env = process.env) {
  return `${COOKIE_NAME}=; ${flags(env, 0)}`;
}

export function isSignedIn(req, env = process.env) {
  return Boolean(env.ADMIN_PASSWORD) && verifySession(parseCookies(req.headers.cookie)[COOKIE_NAME], env);
}

export function requireAuth(req, env = process.env) {
  requirePasswordConfigured(env);
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!verifySession(token, env)) {
    throw new ApiError(401, 'login', 'Please sign in.');
  }
}
