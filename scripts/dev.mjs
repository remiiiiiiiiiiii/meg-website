// Local server for testing the site and the admin on a laptop.
//   ADMIN_PASSWORD=something node scripts/dev.mjs        (then open http://localhost:3000/admin)
// Serves dist/ (built first) and the api/ handlers. Saves go to the local content/ and
// assets/img/uploads/ files (CONTENT_BACKEND=fs), then the site is rebuilt. /version.json is
// faked so the admin's "Live on the site" status works: it shows the last save's id once the rebuild has finished.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const port = Number(process.env.PORT || 3000);
// This laptop only: the dev server signs in with a test password and reads the repo, so it is not offered to the
// rest of the Wi-Fi. HOST=0.0.0.0 opens it to other devices (a phone test) on purpose.
const host = process.env.HOST || '127.0.0.1';

process.env.CONTENT_BACKEND = 'fs';
process.env.ADMIN_COOKIE_SECURE ??= '0'; // plain http on localhost
if (!process.env.ADMIN_PASSWORD) {
  console.error('Set a test password first, for example:  ADMIN_PASSWORD=letmein node scripts/dev.mjs');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

// The response headers vercel.json sets in production (both Content-Security-Policies, HSTS and the rest), every
// rule whose source matches, so the public pages and the admin are tried here under the same rules and a CSP
// problem shows in the browser console. Cache-Control stays no-store on this laptop server.
const VERCEL_HEADERS = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')).headers || [];
function productionHeaders(pathname) {
  const out = {};
  for (const rule of VERCEL_HEADERS) {
    if (!new RegExp(`^${rule.source}$`).test(pathname)) continue;
    for (const { key, value } of rule.headers) if (key.toLowerCase() !== 'cache-control') out[key] = value;
  }
  return out;
}

// Like the real version.json: the commit the live build was made from, its date, and when it was built.
let live = { sha: 'local', committed: new Date().toISOString() };
let builtAt = new Date().toISOString();
let building = false;
let again = false;

function build() {
  if (building) { again = true; return; }
  building = true;
  const from = globalThis.__megLastCommit || live; // the save this build starts from, as a real deploy would
  const p = spawn(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'inherit' });
  p.on('exit', () => {
    building = false;
    if (again) { again = false; build(); return; }
    live = from;
    builtAt = new Date().toISOString();
  });
}

if (spawnSync(process.execPath, ['scripts/build.mjs'], { cwd: root, stdio: 'inherit' }).status !== 0) process.exit(1);

const routes = {};
async function api(name) {
  routes[name] ??= (await import(pathToFileURL(path.join(root, 'api', `${name}.js`)).href)).default;
  return routes[name];
}

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
}

// Only files under dist/ (and admin/ for /admin) are served. A path with a ".." segment, a NUL or a bad
// %-escape is refused before it reaches the file system, and every file must stay inside its folder.
function serveStatic(url, res) {
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { return notFound(res); }
  if (p.includes('\0') || p.includes('\\') || p.split('/').includes('..')) return notFound(res);
  if (p === '/version.json') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ sha: live.sha, built: builtAt, committed: live.committed }));
  }
  // /admin is served straight from admin/ so edits to the editor show on reload without a rebuild.
  const isAdmin = /^\/admin(\/|$)/.test(p);
  const top = isAdmin ? path.join(root, 'admin') : dist;
  const rel = isAdmin ? p.slice('/admin'.length) || '/' : p;
  for (const c of [rel, rel + '.html', path.join(rel, 'index.html')]) {
    if (isAdmin && /(^|\/)(README\.md|tests|\.)/.test(c.replace(/^\/\.html$/, ''))) continue; // not the editor's web files
    const file = path.join(top, c);
    if (!file.startsWith(top + path.sep)) continue;
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, { ...productionHeaders(url.pathname), 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      return fs.createReadStream(file).pipe(res);
    }
  }
  notFound(res);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const m = url.pathname.match(/^\/api\/([a-z]+)$/);
  if (m && fs.existsSync(path.join(root, 'api', `${m[1]}.js`))) {
    const handler = await api(m[1]);
    const isSave = req.method === 'PUT' && m[1] === 'content';
    if (isSave) res.on('finish', () => { if (res.statusCode === 200) build(); });
    return handler(req, res);
  }
  serveStatic(url, res);
}).listen(port, host, () => console.log(`Dev server: http://localhost:${port}  (admin at /admin)`));
