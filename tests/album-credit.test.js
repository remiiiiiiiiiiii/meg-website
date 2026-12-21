// Each orchestral album names its orchestra. An album's own credit wins; an empty one falls back to
// recordings.orchestral_credit, on the Listen rail and on the Discography index alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { repo } from './helpers.js';
import * as pages from '../src/templates/pages.mjs';
import { albumCredit } from '../src/templates/parts.mjs';
import { todayIn } from '../admin/rules.js';

function loadCtx() {
  const ctx = {};
  for (const f of fs.readdirSync(path.join(repo, 'content')).filter((f) => f.endsWith('.json') && f !== 'schema.json')) {
    ctx[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(repo, 'content', f), 'utf8'));
  }
  ctx.today = todayIn();
  ctx.year = ctx.today.slice(0, 4);
  return ctx;
}

// The orchestra label printed for each album title, in page order.
function labels(html, titleCls, subCls) {
  const re = new RegExp(`<span class="${titleCls}">([^<]*)</span>\\s*<span class="${subCls}">([^<]*)</span>`, 'g');
  return Object.fromEntries([...html.matchAll(re)].map((m) => [m[1], m[2]]));
}

test('album credit: an own credit wins, an empty or missing one falls back to the shared line', () => {
  assert.equal(albumCredit({ credit: 'New Zealand Symphony Orchestra' }, 'Hong Kong Philharmonic'), 'New Zealand Symphony Orchestra');
  assert.equal(albumCredit({ credit: '' }, 'Hong Kong Philharmonic'), 'Hong Kong Philharmonic');
  assert.equal(albumCredit({ credit: '   ' }, 'Hong Kong Philharmonic'), 'Hong Kong Philharmonic');
  assert.equal(albumCredit({}, 'Hong Kong Philharmonic'), 'Hong Kong Philharmonic');
});

test('album credit: Listen and Discography print the override and the fallback', () => {
  const ctx = loadCtx();
  ctx.recordings.orchestral = [
    { title: 'Album A', url: '#', cover: 'a.jpg' },
    { title: 'Album B', url: '#', cover: 'b.jpg', credit: '' },
    { title: 'Album C', url: '#', cover: 'c.jpg', credit: 'Sydney Symphony Orchestra' },
  ];
  ctx.recordings.orchestral_credit = 'Hong Kong Philharmonic';
  const want = { 'Album A': 'Hong Kong Philharmonic', 'Album B': 'Hong Kong Philharmonic', 'Album C': 'Sydney Symphony Orchestra' };
  assert.deepEqual(labels(pages.listen(ctx), 'sleeve__title', 'sleeve__sub'), want);
  assert.deepEqual(labels(pages.discography(ctx), 'index__title', 'index__sub'), want);
});

test('album credit: the real content names the NZSO on the Bernstein album only', () => {
  const ctx = loadCtx();
  const title = 'Bernstein: Symphony No. 1 / Concerto for Orchestra';
  for (const [html, t, sub] of [[pages.listen(ctx), 'sleeve__title', 'sleeve__sub'], [pages.discography(ctx), 'index__title', 'index__sub']]) {
    const got = labels(html, t, sub);
    assert.equal(Object.keys(got).length, ctx.recordings.orchestral.length);
    assert.equal(got[title], 'New Zealand Symphony Orchestra');
    for (const [k, v] of Object.entries(got)) if (k !== title) assert.equal(v, ctx.recordings.orchestral_credit, k);
  }
});
