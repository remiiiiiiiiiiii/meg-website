// Small helpers shared by the admin API routes: errors, JSON replies, body reading, CSRF checks.

export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export function send(res, status, body, headers = {}) {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(text);
}

// Wraps a route: catches every error and answers with a plain sentence, never a stack trace.
export function route(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (e) {
      if (e instanceof ApiError) {
        send(res, e.status, { error: e.code, message: e.message, ...e.extra });
      } else {
        console.error('admin api: unexpected error', e && e.name, e && e.message);
        send(res, 500, { error: 'server', message: 'Something went wrong on the server. Try again in a minute. If it keeps happening, tell Rémi.' });
      }
    }
  };
}

export function requireMethod(req, ...methods) {
  if (!methods.includes(req.method)) {
    throw new ApiError(405, 'method', 'That request was not understood.');
  }
}

// Reads the request body into a Buffer, refusing anything above `limit` bytes.
// Works with Vercel's helpers (which may already have consumed the stream) and with a bare Node server.
export async function readRaw(req, limit) {
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > limit) throw tooBig(limit);
  let pre;
  try {
    pre = req.body;
  } catch {
    throw new ApiError(400, 'body', 'The request could not be read.');
  }
  if (pre !== undefined && pre !== null) {
    if (Buffer.isBuffer(pre)) {
      if (pre.length > limit) throw tooBig(limit);
      return pre;
    }
    const buf = Buffer.from(typeof pre === 'string' ? pre : JSON.stringify(pre));
    if (buf.length > limit) throw tooBig(limit);
    return buf;
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw tooBig(limit);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function readJson(req, limit = 1024 * 1024) {
  const raw = await readRaw(req, limit);
  try {
    const v = JSON.parse(raw.toString('utf8') || 'null');
    if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new Error('not an object');
    return v;
  } catch {
    throw new ApiError(400, 'body', 'The request could not be read.');
  }
}

function tooBig(limit) {
  return new ApiError(413, 'too_big', `That is too large. The limit is ${Math.round(limit / 1024 / 1024 * 10) / 10} MB.`);
}

// SameSite=Strict already keeps the cookie off cross-site requests. As a second layer,
// every request that changes something must carry a custom header (which a foreign page cannot
// send without a CORS preflight, and we never answer preflights) and, when the browser sends
// an Origin, it must be this site.
export function checkCsrf(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return;
  if (req.headers['x-requested-with'] !== 'meg-admin') {
    throw new ApiError(403, 'csrf', 'That request was refused. Reload the page and try again.');
  }
  const origin = req.headers.origin;
  if (origin) {
    let host;
    try { host = new URL(origin).host; } catch { host = ''; }
    const mine = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (!host || host !== mine) {
      throw new ApiError(403, 'csrf', 'That request was refused. Reload the page and try again.');
    }
  }
}
