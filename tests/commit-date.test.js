// Review 2: version.json `committed` is the date of the commit being built (scripts/commit-date.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { commitDate, fromGit } from '../scripts/commit-date.mjs';

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const gitSays = (sha, date) => () => `${sha}\n${date}\n`;
const noGit = () => { throw new Error('not a git repository'); };
const github = (date, ok = true) => {
  const calls = [];
  const f = async (url, opts) => { calls.push({ url, auth: opts.headers.Authorization }); return { ok, json: async () => ({ commit: { committer: { date } } }) }; };
  f.calls = calls;
  return f;
};

test('review 2: the date comes from git when git has the commit being built', async () => {
  const head = execFileSync('git', ['log', '-1', '--format=%H %cI'], { encoding: 'utf8' }).trim().split(' ');
  assert.deepEqual(fromGit(process.cwd()), { sha: head[0], date: new Date(head[1]).toISOString() });
  const date = await commitDate({ env: { VERCEL_GIT_COMMIT_SHA: A }, run: gitSays(A, '2026-12-21T10:00:05+08:00'), fetchImpl: github('x') });
  assert.equal(date, '2026-12-21T02:00:05.000Z');
  assert.equal(await commitDate({ env: {}, run: gitSays(A, '2026-12-21T10:00:05Z') }), '2026-12-21T10:00:05.000Z', 'a local build');
});

test('review 2: without a usable checkout, the GitHub API gives the date of VERCEL_GIT_COMMIT_SHA', async () => {
  const env = { VERCEL_GIT_COMMIT_SHA: A, GITHUB_TOKEN: 'test-token', GITHUB_REPO: 'owner/site' };
  const f = github('2026-12-21T02:00:05Z');
  assert.equal(await commitDate({ env, run: noGit, fetchImpl: f }), '2026-12-21T02:00:05.000Z');
  assert.equal(f.calls[0].url, `https://api.github.com/repos/owner/site/commits/${A}`);
  assert.equal(f.calls[0].auth, 'Bearer test-token');
  // git has some other commit checked out: not trusted, GitHub is asked about the right one.
  assert.equal(await commitDate({ env, run: gitSays(B, '2030-01-01T00:00:00Z'), fetchImpl: github('2026-12-21T02:00:05Z') }), '2026-12-21T02:00:05.000Z');
});

test('review 2: when nothing gives a trustworthy date, version.json has no committed', async () => {
  const env = { VERCEL_GIT_COMMIT_SHA: A, GITHUB_TOKEN: 'test-token', GITHUB_REPO: 'owner/site' };
  assert.equal(await commitDate({ env: { VERCEL_GIT_COMMIT_SHA: A }, run: noGit, fetchImpl: github('2026-12-21T02:00:05Z') }), null, 'no token');
  assert.equal(await commitDate({ env, run: noGit, fetchImpl: github('2026-12-21T02:00:05Z', false) }), null, 'GitHub said no');
  assert.equal(await commitDate({ env, run: noGit, fetchImpl: async () => { throw new Error('offline'); } }), null, 'offline');
  assert.equal(await commitDate({ env, run: noGit, fetchImpl: github('garbage') }), null, 'no date in the answer');
  assert.equal(await commitDate({ env: {}, run: noGit }), null, 'a local build outside git');
  assert.equal(await commitDate({ env: { ...env, GITHUB_REPO: 'x/../y?' }, run: noGit, fetchImpl: github('2026-12-21T02:00:05Z') }), null, 'odd repo name');
});
