// The commit date of the commit being built, for dist/version.json `committed`.
//
// The admin's "Live on the site" compares it with the date of Megan's save commit: a deployed commit
// made after her save includes her save, whenever its build ran. (The build-run time could not be used:
// a build of an older commit can finish after a newer save.)
//
// 1. git, from the checkout. Vercel clones with --depth=10, and a shallow clone still has the commit it
//    builds, so `git log -1` works there. Used only when it is the commit Vercel says it is building.
// 2. The GitHub API, for VERCEL_GIT_COMMIT_SHA, when there is no usable checkout and the build has
//    GITHUB_TOKEN and GITHUB_REPO (the admin's own settings).
// 3. Otherwise null: version.json has no `committed`, and the admin says "Live" only when version.json
//    names the save's own commit. Never too early, at worst it waits for that exact build.
import { execFileSync } from 'node:child_process';

const SHA = /^[0-9a-f]{40}$/;

export function fromGit(cwd, run = execFileSync) {
  try {
    const [sha, date] = run('git', ['log', '-1', '--format=%H%n%cI'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n');
    return SHA.test(sha) && Number.isFinite(Date.parse(date)) ? { sha, date: new Date(date).toISOString() } : null;
  } catch {
    return null;
  }
}

export async function commitDate({ env = process.env, cwd = process.cwd(), run, fetchImpl = globalThis.fetch } = {}) {
  const wanted = env.VERCEL_GIT_COMMIT_SHA;
  const git = fromGit(cwd, run);
  if (git && (!wanted || git.sha === wanted)) return git.date;
  if (!wanted || !SHA.test(wanted) || !env.GITHUB_TOKEN || !/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO || '') || !fetchImpl) return null;
  try {
    const r = await fetchImpl(`https://api.github.com/repos/${env.GITHUB_REPO}/commits/${wanted}`, {
      headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'meg-site-build' },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const date = (await r.json())?.commit?.committer?.date;
    return Number.isFinite(Date.parse(date)) ? new Date(date).toISOString() : null;
  } catch {
    return null;
  }
}
