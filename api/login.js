import { route, send, requireMethod, readJson, checkCsrf, ApiError } from './_lib/http.js';
import {
  passwordMatches, requirePasswordConfigured, sessionCookie, isSignedIn, deviceCookie, verifyDevice, parseCookies, DEVICE_COOKIE,
} from './_lib/auth.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Best effort against guessing many passwords: after 8 wrong tries in 15 minutes, further tries are
// refused for the rest of that window, the right password included (checking it while locked would let
// a guesser keep going). The counter is per "known device" when the browser has signed in here before
// (a signed cookie, see auth.js), otherwise per address. So wrong guesses from someone else on the same
// school or cafe Wi-Fi only lock out browsers that have never signed in, not Megan's own phone or laptop,
// and a guesser without that cookie still gets 8 tries per address. Each server instance counts on its own;
// together with the 1 second delay and a long password this is enough for one user.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 8;
export const fails = new Map();
function who(req) {
  const device = verifyDevice(parseCookies(req.headers.cookie)[DEVICE_COOKIE]);
  if (device) return `device:${device}`;
  return 'ip:' + String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}
function tooMany(key, now = Date.now()) {
  const e = fails.get(key);
  if (!e || now - e.since > WINDOW_MS) { fails.delete(key); return false; }
  return e.count >= MAX_FAILS;
}
// The map is kept small without ever resetting a lockout that is still running: entries whose window
// is over go first; past MAX_ENTRIES, counters that have not reached the limit go, oldest first; only past
// HARD_MAX (thousands of locked addresses, 8 wrong tries each) do the oldest lockouts go.
export const MAX_ENTRIES = 1000;
export const HARD_MAX = 10000;
export function noteFail(key, now = Date.now()) {
  const e = fails.get(key);
  if (!e || now - e.since > WINDOW_MS) {
    fails.delete(key); // re-added at the end, so the map stays in order of `since`
    fails.set(key, { since: now, count: 1 });
  } else e.count += 1;
  if (fails.size <= MAX_ENTRIES) return;
  for (const [k, v] of fails) {
    if (now - v.since <= WINDOW_MS) break;
    fails.delete(k);
  }
  for (const [k, v] of fails) {
    if (fails.size <= MAX_ENTRIES) break;
    if (v.count < MAX_FAILS && k !== key) fails.delete(k);
  }
  for (const k of fails.keys()) {
    if (fails.size <= HARD_MAX) break;
    if (k !== key) fails.delete(k);
  }
}

export default route(async (req, res) => {
  requireMethod(req, 'GET', 'POST');
  // GET /api/login says whether this browser is signed in, always with 200, so the admin can show
  // the sign-in form on first load without a failed request.
  if (req.method === 'GET') return send(res, 200, { signedIn: isSignedIn(req) });
  checkCsrf(req);
  requirePasswordConfigured();
  const key = who(req);
  if (tooMany(key)) throw new ApiError(429, 'slow_down', 'Too many wrong passwords. Wait a few minutes and try again.');
  const body = await readJson(req, 4096);
  if (typeof body.password !== 'string' || body.password.length > 500 || !passwordMatches(body.password)) {
    noteFail(key);
    await wait(Number(process.env.ADMIN_LOGIN_DELAY_MS ?? 1000));
    throw new ApiError(401, 'wrong_password', "That password didn't work. Check it and try again.");
  }
  fails.delete(key);
  send(res, 200, { ok: true }, { 'Set-Cookie': [sessionCookie(), deviceCookie(process.env, parseCookies(req.headers.cookie)[DEVICE_COOKIE])] });
});
