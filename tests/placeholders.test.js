// Placeholders stay off the public site: links whose address is # or empty, and audio clips whose file is not
// in the repo yet. The content JSON keeps them, so they come back on their own once Megan fills them in.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { repo } from './helpers.js';
import * as pages from '../src/templates/pages.mjs';
import { md, mdi } from '../src/templates/helpers.mjs';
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
const PAGES = ['home', 'album', 'biography', 'contact', 'discography', 'gallery', 'listen', 'press', 'schedule', 'teaching', 'video'];
const renderAll = (ctx) => Object.fromEntries(PAGES.map((p) => [p, pages[p](ctx)]));
const deadLinks = (html) => [...html.matchAll(/href="(\s*#?\s*)"/g)].map((m) => m[0]);

test('placeholders: the real content renders no link to # or to nothing', () => {
  for (const [page, html] of Object.entries(renderAll(loadCtx()))) assert.deepEqual(deadLinks(html), [], page);
});

test('placeholders: the listen page keeps real streaming links and drops the # ones', () => {
  const ctx = loadCtx();
  const html = pages.listen(ctx);
  for (const s of ctx.recordings.streaming_links) {
    const shown = html.includes(`>${s.label}</a>`);
    assert.equal(shown, s.url.trim() !== '#' && s.url.trim() !== '', `${s.label} (${s.url})`);
  }
});

test('placeholders: every link field set to # or empty leaves no dead link, and no empty heading or wrapper', () => {
  const ctx = loadCtx();
  const blank = (list, v) => (list || []).forEach((x, i) => { x.url = i % 2 ? '' : v; });
  blank(ctx.site.socials, '#');
  blank(ctx.site.related_links, '  #  ');
  blank(ctx.album.streaming, '#');
  ctx.album.listen_url = '#';
  ctx.album.buy_url = '';
  blank(ctx.concerts.concerts, '#');
  blank(ctx.concerts.archive, '#');
  ctx.contact.elsewhere = [{ label: 'Instagram', url: '#' }];
  ctx.contact.form_endpoint = '#';
  blank(ctx.recordings.orchestral, '#');
  blank(ctx.recordings.streaming_links, '#');
  const out = renderAll(ctx);
  for (const [page, html] of Object.entries(out)) {
    assert.deepEqual(deadLinks(html), [], page);
    assert.doesNotMatch(html, /<p class="actions[^"]*">\s*<\/p>/, `${page}: an actions row with no buttons`);
    assert.doesNotMatch(html, /<ul[^>]*>\s*<\/ul>/, `${page}: an empty list`);
  }
  assert.doesNotMatch(out.album, /class="platforms"/, 'no streaming list without links');
  assert.doesNotMatch(out.contact, new RegExp(`<dt>${ctx.contact.elsewhere_label}</dt>`), 'no Elsewhere heading without links');
  assert.match(out.contact, /data-endpoint=""/, 'a # delivery address means none: the form falls back to email');
  assert.doesNotMatch(out.listen, /aria-label="Listen elsewhere"/, 'no streaming list on the listen page');
  // The album covers still show, just without a link.
  for (const x of ctx.recordings.orchestral) assert.ok(out.listen.includes(x.title.replace(/&/g, '&amp;')) || out.listen.includes(x.title), x.title);
});

test('placeholders: a Markdown link to a bare # keeps its words only', () => {
  assert.equal(mdi('see [the dates](#)'), 'see the dates');
  assert.doesNotMatch(md('[x](#)'), /href/);
  assert.match(mdi('[form](#form)'), /href="#form"/, 'a link to a part of the page still works');
});

test('audio: clips whose file is missing are left out, and with none the section and audio.js are too', () => {
  const ctx = loadCtx();
  ctx.recordings.audio = ctx.recordings.audio.map((x) => ({ ...x, file: 'assets/audio/not-here-yet.mp3' }));
  const html = pages.listen(ctx);
  assert.doesNotMatch(html, /tracks--audio|data-audio|<audio/);
  assert.ok(!html.includes(ctx.recordings.audio_heading.replace(/&/g, '&amp;')), 'no audio heading');
  assert.doesNotMatch(html, /assets\/js\/audio\.js/);
  assert.doesNotMatch(html, /aria-label="Audio"|class="audio"/);
});

test('audio: a clip whose file exists shows with its play button, and the others stay off', () => {
  const ctx = loadCtx();
  const real = 'assets/video/meg-previews.mp4'; // any file in the repo; the build only checks it exists
  assert.ok(fs.existsSync(path.join(repo, real)));
  ctx.recordings.audio = [
    { title: 'Here', detail: 'solo flute', file: real },
    { title: 'Not yet', detail: 'solo flute', file: 'assets/audio/not-here-yet.mp3' },
  ];
  const html = pages.listen(ctx);
  assert.equal((html.match(/data-audio-play/g) || []).length, 1);
  assert.equal((html.match(/<li data-row data-audio>/g) || []).length, 1);
  assert.ok(html.includes('Here') && !html.includes('Not yet'));
  assert.match(html, /<script src="assets\/js\/audio\.js\?v=[0-9a-f]{10}" defer><\/script>/);
  assert.ok(html.includes(ctx.recordings.audio_footnote), 'the "more coming" note shows while some clips are missing');
});
