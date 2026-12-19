import { route, send, requireMethod, readJson, checkCsrf, ApiError } from './_lib/http.js';
import { passwordMatches, requirePasswordConfigured, sessionCookie } from './_lib/auth.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default route(async (req, res) => {
  requireMethod(req, 'POST');
  checkCsrf(req);
  requirePasswordConfigured();
  const body = await readJson(req, 4096);
  if (typeof body.password !== 'string' || body.password.length > 500 || !passwordMatches(body.password)) {
    await wait(Number(process.env.ADMIN_LOGIN_DELAY_MS ?? 1000));
    throw new ApiError(401, 'wrong_password', "That password didn't work. Check it and try again.");
  }
  send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie() });
});
