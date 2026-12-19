import { route, send, requireMethod, checkCsrf } from './_lib/http.js';
import { clearCookie } from './_lib/auth.js';

export default route(async (req, res) => {
  requireMethod(req, 'POST');
  checkCsrf(req);
  send(res, 200, { ok: true }, { 'Set-Cookie': clearCookie() });
});
