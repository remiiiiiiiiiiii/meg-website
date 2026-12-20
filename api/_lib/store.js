// Where content lives. Two backends with the same shape:
//   github: reads and commits through the GitHub Git Data API (what runs on Vercel)
//   fs:     reads and writes the local files (CONTENT_BACKEND=fs, for testing on a laptop)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ApiError } from './http.js';
import { collectionPath, UPLOAD_DIR } from './content.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function backendName(env = process.env) {
  return env.CONTENT_BACKEND === 'fs' ? 'fs' : 'github';
}

// Plain sentences for a missing setting. Returns null when everything is set.
export function configProblem(env = process.env) {
  if (backendName(env) === 'fs') return null;
  if (!env.GITHUB_TOKEN) return "The site isn't connected to GitHub yet. Ask Rémi to add GITHUB_TOKEN in Vercel.";
  if (!env.GITHUB_REPO || !/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO)) return "The site doesn't know which GitHub project to save to. Ask Rémi to add GITHUB_REPO in Vercel.";
  const branch = env.GITHUB_BRANCH || 'main';
  if (!/^[\w./-]+$/.test(branch) || branch.includes('..')) return 'The saving branch name looks wrong. Ask Rémi to check GITHUB_BRANCH in Vercel.';
  return null;
}

export function getStore(env = process.env) {
  const problem = configProblem(env);
  if (problem) throw new ApiError(503, 'not_configured', problem);
  return backendName(env) === 'fs' ? fsStore(env) : githubStore(env);
}

// ---- GitHub ---------------------------------------------------------------

function githubStore(env) {
  const repo = env.GITHUB_REPO;
  const branch = env.GITHUB_BRANCH || 'main';
  const base = `https://api.github.com/repos/${repo}`;

  async function gh(method, url, body, accept = 'application/vnd.github+json') {
    let r;
    try {
      r = await fetch(base + url, {
        method,
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: accept,
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'meg-website-admin',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new ApiError(502, 'github', "Couldn't reach GitHub. Check the internet connection and try again.");
    }
    if (!r.ok) throw githubError(r.status, method, url);
    return accept.includes('raw') ? r.text() : r.json();
  }

  const listings = new Map();
  const refPath = `/git/ref/heads/${branch}`;
  const head = async () => (await gh('GET', refPath)).object.sha;
  const readAt = (name, ref) => gh('GET', `/contents/${collectionPath(name)}?ref=${encodeURIComponent(ref)}`, null, 'application/vnd.github.raw+json');

  return {
    name: 'github',
    head,
    async read(name) {
      const sha = await head();
      const text = await readAt(name, sha);
      return { text, head: sha };
    },
    // True when a file is on the branch. Lists the folder once per request (one call for many files).
    async exists(filePath) {
      const dir = filePath.slice(0, filePath.lastIndexOf('/'));
      if (!listings.has(dir)) {
        listings.set(dir, gh('GET', `/contents/${dir.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`)
          .then((items) => new Set(Array.isArray(items) ? items.map((x) => x.path) : []))
          .catch((e) => { if (e instanceof ApiError && e.code === 'github_missing') return new Set(); throw e; }));
      }
      return (await listings.get(dir)).has(filePath);
    },
    async putBlob(buffer) {
      const r = await gh('POST', '/git/blobs', { content: buffer.toString('base64'), encoding: 'base64' });
      return r.sha;
    },
    // One commit with the collection file and any uploaded images.
    async commit({ name, text, uploads, message, baseHead }) {
      let parent = await head();
      if (baseHead && parent !== baseHead) {
        // The branch moved. That only matters if this very file changed in the meantime.
        const [then, now] = await Promise.all([readAt(name, baseHead), readAt(name, parent)]);
        if (then !== now) throw conflict();
      }
      const current = await readAt(name, parent);
      if (current === text && uploads.length === 0) return { unchanged: true, head: parent };
      const commitObj = await gh('GET', `/git/commits/${parent}`);
      const entries = [{ path: collectionPath(name), mode: '100644', type: 'blob', content: text }];
      for (const u of uploads) entries.push({ path: u.path, mode: '100644', type: 'blob', sha: u.blob });
      const tree = await gh('POST', '/git/trees', { base_tree: commitObj.tree.sha, tree: entries });
      const created = await gh('POST', '/git/commits', { message, tree: tree.sha, parents: [parent] });
      try {
        await gh('PATCH', `/git/refs/heads/${branch}`, { sha: created.sha, force: false });
      } catch (e) {
        if (e instanceof ApiError && e.code === 'github_ref_moved') throw conflict();
        throw e;
      }
      // The commit's own date (set by GitHub): the admin compares it with version.json `committed`.
      return { commit: created.sha, head: created.sha, committed: created.committer?.date || null };
    },
  };
}

function conflict() {
  return new ApiError(409, 'conflict', 'Someone else saved this section while you were editing. Reload the page to see their changes, then make your edit again.');
}

function githubError(status, method, url) {
  console.error('admin api: github said', status, method, url.split('?')[0]);
  if (status === 401 || status === 403) return new ApiError(502, 'github_auth', "GitHub refused the connection. The access token may have expired. Ask Rémi to make a new GITHUB_TOKEN in Vercel.");
  if (status === 404) return new ApiError(502, 'github_missing', "GitHub can't find the project or branch. Ask Rémi to check GITHUB_REPO and GITHUB_BRANCH in Vercel.");
  if (status === 422 && method === 'PATCH') return new ApiError(409, 'github_ref_moved', 'The branch moved.');
  return new ApiError(502, 'github', "GitHub didn't answer properly. Try again in a minute.");
}

// ---- local files ----------------------------------------------------------

function fsStore(env) {
  const root = env.CONTENT_ROOT ? path.resolve(env.CONTENT_ROOT) : repoRoot;
  const file = (name) => path.join(root, collectionPath(name));

  // A stand-in for the branch head: a hash of the one file being edited, so the
  // "someone else saved" check still means "this file changed since you opened it".
  const fileHash = (name) => crypto.createHash('sha1').update(fs.readFileSync(file(name))).digest('hex');

  return {
    name: 'fs',
    head: async () => 'local',
    async exists(filePath) {
      const target = path.resolve(root, filePath);
      return target.startsWith(root + path.sep) && fs.existsSync(target) && fs.statSync(target).isFile();
    },
    async read(name) {
      return { text: fs.readFileSync(file(name), 'utf8'), head: fileHash(name) };
    },
    async putBlob(buffer, uploadPath) {
      const target = path.join(root, uploadPath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, buffer);
      return null;
    },
    async commit({ name, text, uploads, baseHead }) {
      if (baseHead && fileHash(name) !== baseHead) throw conflict();
      const current = fs.readFileSync(file(name), 'utf8');
      if (current === text && uploads.length === 0) return { unchanged: true, head: fileHash(name) };
      fs.writeFileSync(file(name), text);
      const sha = crypto.randomBytes(20).toString('hex');
      const committed = new Date().toISOString();
      globalThis.__megLastCommit = { sha, committed }; // read by scripts/dev.mjs for its /version.json
      return { commit: sha, head: fileHash(name), committed };
    },
  };
}
