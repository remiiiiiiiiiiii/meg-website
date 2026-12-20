// Findings 2, 4, 5, 6 (the publish function and the status line), 7 (time zone) and 14 (live check).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { snapshot, forSaving, toFormPath, parseProblem, freshStatus, statusOnEdit, afterSave, afterSaveError } from '../admin/publish.js';
import { today, isLive } from '../admin/time.js';
import { todayIn, SITE_ZONE } from '../admin/rules.js';
import { repo } from './helpers.js';

const concerts = () => ({
  heading: 'Concerts',
  concerts: [
    { date: '2027-03-01', title: 'Later', url: 'https://later.example' },
    { date: '2026-12-01', title: 'Bach Brandenburgs', url: 'https://bach.example' },
    { date: '2028-01-01', title: 'New one', url: 'javascript:alert(1)' },
    { date: '2027-01-15', title: 'Middle', url: 'https://middle.example' },
  ],
});

test('finding 4: a server problem lands on the concert it is about, not on its sorted position', () => {
  const data = concerts();
  const { data: sent, order } = forSaving('concerts', data);
  assert.deepEqual(sent.concerts.map((c) => c.title), ['Bach Brandenburgs', 'Middle', 'Later', 'New one']);
  // The form's own order is untouched.
  assert.deepEqual(data.concerts.map((c) => c.title), ['Later', 'Bach Brandenburgs', 'New one', 'Middle']);
  // The server reports the bad link at sent position 3 ("New one"); in the form that is index 2.
  const p = parseProblem("concerts.concerts[3].url: won't work as a link. Use an https:// address");
  assert.equal(p.path, 'concerts[3].url');
  assert.equal(toFormPath(p.path, order), 'concerts[2].url');
  assert.equal(data.concerts[2].title, 'New one');
  // Other paths, and other sections, are left alone.
  assert.equal(toFormPath('heading', order), 'heading');
  assert.equal(toFormPath('archive[0].url', order), 'archive[0].url');
  assert.equal(toFormPath('reviews[3].quote', null), 'reviews[3].quote');
});

test('finding 4: the order of concerts in memory is not a change', () => {
  const data = concerts();
  const before = snapshot('concerts', data);
  data.concerts.reverse();
  assert.equal(snapshot('concerts', data), before);
  data.concerts[0].title += '!';
  assert.notEqual(snapshot('concerts', data), before);
});

test('finding 5: text typed during a save is not shown as published', () => {
  const bio = { heading: 'Biography', body: 'Text A' };
  const { data: sent } = forSaving('biography', bio);
  const sentSnapshot = snapshot('biography', sent);
  bio.body = 'Text A B'; // typed while the request was on its way
  assert.equal(sent.body, 'Text A', 'what was sent is a copy');
  const next = afterSave({ sentSnapshot, nowSnapshot: snapshot('biography', bio), unchanged: false });
  assert.equal(next.kind, 'dirty');
  assert.equal(next.dirty, true);
  assert.equal(next.rerender, false, 'the form keeps the new text');
  assert.match(next.text, /Press Publish again/);
  const clean = afterSave({ sentSnapshot, nowSnapshot: sentSnapshot, unchanged: false });
  assert.deepEqual([clean.kind, clean.dirty, clean.watch], ['saved', false, true]);
  assert.equal(afterSave({ sentSnapshot, nowSnapshot: sentSnapshot, unchanged: true }).kind, 'unchanged');
});

test('finding 2: a sign-in failure during Publish never leaves "Publishing..." behind', () => {
  const next = afterSaveError({ status: 401, code: 'login', message: 'Please sign in.' });
  assert.equal(next.kind, 'dirty');
  assert.equal(next.resume, true, 'the section and its edits are kept for after the sign-in');
  for (const e of [{ status: 409, code: 'conflict' }, { status: 422, code: 'invalid', problems: ['x.y: z'] }, { status: 0, message: "Couldn't reach the server." }, { status: 502, code: 'github', message: 'GitHub' }]) {
    assert.notEqual(afterSaveError(e).kind, 'saving', JSON.stringify(e));
  }
  assert.equal(afterSaveError({ status: 409, code: 'conflict' }).conflict, true);
});

test('finding 6: each section starts with a fresh status line, and fixing a field clears an old error', () => {
  assert.deepEqual(freshStatus(), { kind: 'idle', text: '', href: null });
  assert.equal(statusOnEdit('error', true), 'dirty');
  assert.equal(statusOnEdit('error', false), 'idle');
  assert.equal(statusOnEdit('saving', true), null, 'typing during a save does not touch the status');
  assert.equal(statusOnEdit('dirty', false), 'idle');
  assert.equal(statusOnEdit('live', true), 'dirty');
  assert.equal(statusOnEdit('unchanged', true), 'dirty');
});

test('finding 7: "today" is the date in Hong Kong for the admin, the build and the page script', () => {
  assert.equal(SITE_ZONE, 'Asia/Hong_Kong');
  // 20 December 2026, 17:30 UTC is already 21 December, 01:30 in Hong Kong.
  const late = new Date(Date.UTC(2026, 11, 20, 17, 30));
  assert.equal(todayIn(SITE_ZONE, late), '2026-12-21');
  assert.equal(today(late), '2026-12-21');
  // 21 December, 15:59 UTC is 23:59 in Hong Kong, still the 21st; a minute later is the 22nd.
  assert.equal(today(new Date(Date.UTC(2026, 11, 21, 15, 59))), '2026-12-21');
  assert.equal(today(new Date(Date.UTC(2026, 11, 21, 16, 0))), '2026-12-22');
  // The build and assets/js/main.js use the same zone.
  assert.match(fs.readFileSync(path.join(repo, 'scripts/build.mjs'), 'utf8'), /ctx\.today = todayIn\(SITE_ZONE, now\)/);
  assert.match(fs.readFileSync(path.join(repo, 'assets/js/main.js'), 'utf8'), /timeZone: "Asia\/Hong_Kong"/);
});

test('finding 7: the page script and the admin agree on the date, run in other zones', async () => {
  const { spawnSync } = await import('node:child_process');
  const code = `
    const src = require('fs').readFileSync(${JSON.stringify(path.join(repo, 'assets/js/main.js'))}, 'utf8');
    const m = /const today = (\\(function \\(\\) \\{[\\s\\S]*?\\}\\)\\(\\));/.exec(src);
    console.log(eval(m[1]));`;
  const expected = todayIn(SITE_ZONE, new Date());
  for (const tz of ['America/Los_Angeles', 'UTC', 'Pacific/Kiritimati', 'Asia/Hong_Kong']) {
    const r = spawnSync(process.execPath, ['-e', code], { env: { ...process.env, TZ: tz }, encoding: 'utf8' });
    assert.equal(r.stdout.trim(), expected, `${tz}: ${r.stderr}`);
  }
});

test('review 2: "Live on the site" goes by commit dates, so a late build of an older commit never counts', () => {
  const saved = '2026-12-21T10:00:00Z'; // the save's commit date
  assert.equal(isLive({ sha: 'abc', committed: '2026-12-21T10:00:00Z' }, 'abc', saved), true, 'the same commit');
  assert.equal(isLive({ sha: 'abc' }, 'abc', saved), true, 'the same commit, no dates');
  assert.equal(isLive({ sha: 'later', committed: '2026-12-21T10:03:00Z', built: '2026-12-21T10:05:00Z' }, 'abc', saved), true,
    'someone else committed on top of the save');
  // The bug: commit "older" was made at 09:58, before the save, and its build ran from 09:59 to 10:01.
  // The old check compared the build time with the save and said Live a minute early.
  assert.equal(isLive({ sha: 'older', committed: '2026-12-21T09:58:00Z', built: '2026-12-21T10:01:00Z' }, 'abc', saved), false,
    'an older commit built after the save');
  assert.equal(isLive({ sha: 'older', built: '2026-12-21T10:01:00Z' }, 'abc', saved), false, 'build time alone never counts');
  assert.equal(isLive({ sha: 'x', committed: saved }, 'abc', saved), false, 'the same second is not enough');
  assert.equal(isLive({ sha: 'x', committed: '2026-12-21T18:01:00+08:00' }, 'abc', saved), true, 'any time zone offset');
  assert.equal(isLive({ sha: 'x', committed: 'not a time' }, 'abc', saved), false);
  assert.equal(isLive(null, 'abc', saved), false);
  assert.equal(isLive({ sha: 'x', committed: '2026-12-21T10:01:00Z' }, 'abc', null), false, 'a save without a date waits for its own commit');
});
