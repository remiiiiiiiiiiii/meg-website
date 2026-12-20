// Megan's site editor. Plain JavaScript, no build step.
// The forms are made from the field list the server sends (content/schema.json), so a field added
// to the schema shows up here without any change to this file.
import { ICONS } from './icons.js';
import * as md from './md.js';
import { shrink } from './image.js';
import { humanDate, today, to24, from24, isLive } from './time.js';
import { checkFields } from './rules.js';
import { snapshot, forSaving, toFormPath, parseProblem, freshStatus, statusOnEdit, afterSave, afterSaveError } from './publish.js';

// ---- small helpers -------------------------------------------------------------------------

const $ = (sel, el = document) => el.querySelector(sel);
let uid = 0;
const nextId = () => `f${++uid}`;

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(kid));
  }
  return el;
}

export function icon(name) {
  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
  return span;
}

function fillIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    el.replaceWith(icon(el.dataset.icon));
  });
}

// ---- section names and where each one shows on the site -----------------------------------------

const SECTIONS = {
  concerts: { intro: "Add a concert and it appears on the Schedule page and the home page. Past concerts move to Already happened by themselves.", label: 'Concerts', hint: 'Upcoming and past concerts', page: '/schedule' },
  home: { intro: "The words on the front page, and the closing quote.", label: 'Home page', hint: 'The words on the front page', page: '/' },
  biography: { intro: "Your story, your portrait and the words around them.", label: 'Biography', hint: 'Your story and portrait', page: '/biography' },
  gallery: { intro: "The photos on the gallery page. Each photo needs a short description for people who cannot see it.", label: 'Photos', hint: 'The photo gallery', page: '/gallery' },
  album: { intro: "The Silver Skies page: cover, tracks, credits and where to listen or buy.", label: 'Album', hint: 'Silver Skies: tracks, credits, links', page: '/album' },
  recordings: { intro: "The audio clips and streaming links on the Listen page, and the orchestral recordings.", label: 'Recordings', hint: 'Audio clips and streaming links', page: '/listen' },
  videos: { intro: "The YouTube videos on the Video page.", label: 'Videos', hint: 'YouTube videos', page: '/video' },
  press: { intro: "Reviews and quotes about your playing.", label: 'Press', hint: 'Reviews and quotes', page: '/press' },
  teaching: { intro: "The Teaching page: what you offer and how lessons work.", label: 'Teaching', hint: 'Lessons and masterclasses', page: '/teaching' },
  contact: { intro: "Your email, booking details and the links on the Contact page.", label: 'Contact', hint: 'Email, bookings and links', page: '/contact' },
  site: { intro: "The name, menu, footer, social links and the big photo on the home page.", label: 'Site settings', hint: 'Name, menu, footer, big photo', page: '/' },
};
const ORDER = Object.keys(SECTIONS);
const sectionLabel = (c) => SECTIONS[c.name]?.label || c.title;
const sectionHint = (c) => SECTIONS[c.name]?.hint || c.description;

// What the "Add" button says for each list. Unknown lists fall back to the field's own label.
const ADD_WORDS = {
  concerts: 'a concert', archive: 'an earlier concert', images: 'a photo', reviews: 'a review', videos: 'a video',
  nav: 'a menu link', socials: 'a link', related_links: 'a link', elsewhere: 'a link', tracklist: 'a track',
  credits: 'a credit', streaming: 'a streaming link', streaming_links: 'a streaming link', audio: 'an audio clip',
  orchestral: 'a recording', offerings: 'an offering',
};
function addWord(f) {
  if (ADD_WORDS[f.key]) return ADD_WORDS[f.key];
  const l = f.label.toLowerCase().replace(/s$/, '');
  return `an item to ${l}`;
}

// ---- talking to the server -----------------------------------------------------------------------

class ApiProblem extends Error {
  constructor(status, body) {
    super(body?.message || 'Something went wrong. Try again in a minute.');
    this.status = status;
    this.code = body?.error;
    this.problems = body?.problems || [];
  }
}

async function api(method, url, body, { raw = false } = {}) {
  let r;
  try {
    r = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        'x-requested-with': 'meg-admin',
        ...(body && !raw ? { 'Content-Type': 'application/json' } : {}),
        ...(raw ? { 'Content-Type': body.type || 'application/octet-stream' } : {}),
      },
      body: body ? (raw ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiProblem(0, { message: "Couldn't reach the server. Check the internet connection and try again." });
  }
  let json = null;
  try { json = await r.json(); } catch { /* not JSON */ }
  if (!r.ok) {
    if (r.status === 401 && json?.error === 'login') {
      // Keep the open section (and any unpublished edits) in memory across the sign-in screen.
      if (state.cur && state.dirty) state.resume = state.cur;
      showLogin();
    }
    if (r.status === 413 || (!json && r.status >= 400)) {
      throw new ApiProblem(r.status, { message: r.status === 413 ? 'That is too large to send.' : 'The server did not answer properly. Try again in a minute.' });
    }
    throw new ApiProblem(r.status, json);
  }
  return json;
}

// ---- state ----------------------------------------------------------------------------------------

const state = {
  collections: [],
  problem: null,
  cur: null, // the open section
  dirty: false,
  status: { kind: 'idle', text: '', href: null }, // always about the open section; route() resets it
  watch: 0,
  resume: null, // the section to come back to after signing in again
  lastHash: '#/',
  routing: false,
};

// Concerts are saved soonest first, so their order in memory does not count as a change (publish.js).
const snapshotOf = (cur) => snapshot(cur.name, cur.data);

function markDirty() {
  if (!state.cur) return;
  state.dirty = snapshotOf(state.cur) !== state.cur.snapshot;
  const next = statusOnEdit(state.status.kind, state.dirty);
  if (next) setStatus(next);
  paintStatus();
}

window.addEventListener('beforeunload', (e) => {
  if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
});

// ---- screens: login, list, editor ------------------------------------------------------------------

const APP_TITLE = 'Site editor for Megan Sterling';

function showLogin() {
  $('#app').hidden = true;
  $('#topbar').hidden = true;
  $('#skip-link').hidden = true;
  $('#editor').hidden = true; // one main landmark at a time
  $('#login').hidden = false;
  document.title = `Sign in · ${APP_TITLE}`;
  $('#password').focus();
}

function showApp() {
  $('#login').hidden = true;
  $('#topbar').hidden = false;
  $('#skip-link').hidden = false;
  $('#editor').hidden = false;
  $('#app').hidden = false;
}

// Skip link: to the open section's heading, or on a phone's list view to the first section.
$('#skip-link').addEventListener('click', (e) => {
  e.preventDefault(); // the address bar keeps the section; #editor is not a section
  const editor = $('#editor');
  const target = getComputedStyle(editor).display !== 'none' ? ($('#editor h1') || editor) : $('#section-list a');
  if (target && !target.hasAttribute('tabindex') && target.tagName === 'H1') target.setAttribute('tabindex', '-1');
  target?.focus();
});

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#login-error');
  const btn = $('#login-submit');
  err.hidden = true;
  btn.disabled = true;
  btn.textContent = 'Checking';
  try {
    await api('POST', '/api/login', { password: $('#password').value });
    $('#password').value = '';
    await start();
  } catch (e2) {
    err.textContent = e2.message;
    err.hidden = false;
    $('#password').select();
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign in';
  }
});

$('#sign-out').addEventListener('click', async () => {
  if (state.dirty && !confirm('You have changes that are not published. Sign out anyway?')) return;
  try { await api('POST', '/api/logout', {}); } catch { /* ignore */ }
  state.dirty = false;
  state.cur = null;
  state.resume = null;
  showLogin();
});

function sortedCollections() {
  const rank = (n) => (ORDER.includes(n) ? ORDER.indexOf(n) : ORDER.length);
  return [...state.collections].sort((a, b) => rank(a.name) - rank(b.name));
}

function paintSectionList(activeName) {
  const ul = $('#section-list');
  ul.replaceChildren(
    ...sortedCollections().map((c) => h('li', {},
      h('a', { href: `#/${c.name}`, class: 'section-link', 'aria-current': c.name === activeName ? 'page' : null },
        h('span', { class: 'section-name' }, sectionLabel(c)),
        h('span', { class: 'section-hint' }, sectionHint(c))))),
  );
}

async function start() {
  // Asks first whether the cookie is still good, so a signed-out visit shows the sign-in form
  // without a failed request in the console.
  try {
    const who = await api('GET', '/api/login');
    if (who && who.signedIn === false) { showLogin(); return; }
  } catch { /* fall through: the next request says what is wrong */ }
  try {
    const list = await api('GET', '/api/content');
    showApp();
    state.collections = list.collections;
    state.problem = list.problem;
    const notice = $('#setup-notice');
    notice.textContent = list.problem || '';
    notice.hidden = !list.problem;
  } catch (e) {
    if (e.code === 'login') return;
    showApp();
    $('#editor').replaceChildren(errorBox(e.message, start));
    return;
  }
  // Signed out in the middle of editing: come back to the same section with the edits still there.
  const back = state.resume;
  state.resume = null;
  if (back && back === state.cur && state.dirty && location.hash === `#/${back.name}`) {
    state.lastHash = location.hash;
    $('#app').dataset.view = 'editor';
    paintSectionList(back.name);
    document.title = `${SECTIONS[back.name]?.label || back.title} · ${APP_TITLE}`;
    renderEditor();
    setStatus('dirty', state.status.kind === 'saving' || state.status.text
      ? 'You are signed in again. Your changes are still here and not published yet. Press Publish to try again.'
      : '');
    focusHeading();
    return;
  }
  await route();
}

function focusHeading() {
  const h1 = $('#editor h1');
  if (!h1) return;
  h1.setAttribute('tabindex', '-1');
  h1.focus({ preventScroll: true });
}

function skeleton() {
  return h('div', { class: 'skeleton', 'aria-busy': 'true', 'aria-label': 'Loading' },
    h('div', { class: 'sk sk-title' }), h('div', { class: 'sk sk-line' }), h('div', { class: 'sk sk-field' }), h('div', { class: 'sk sk-field' }), h('div', { class: 'sk sk-field' }));
}

function errorBox(message, retry) {
  return h('div', { class: 'state state-error', role: 'alert' },
    icon('circle-alert'),
    h('p', {}, message),
    retry ? h('button', { class: 'btn', type: 'button', onclick: retry }, icon('rotate-cw'), 'Try again') : null);
}

window.addEventListener('hashchange', async () => {
  if (state.routing) { state.routing = false; return; }
  if (state.dirty && !confirm('You have changes that are not published yet. Leave without publishing?')) {
    state.routing = true;
    location.hash = state.lastHash;
    return;
  }
  state.dirty = false;
  await route();
});

async function route() {
  state.lastHash = location.hash || '#/';
  const name = (location.hash.match(/^#\/([a-z0-9-]+)$/) || [])[1];
  const layout = $('#app');
  layout.dataset.view = name ? 'editor' : 'list';
  paintSectionList(name);
  // The status line belongs to the open section: a message from the last one never carries over.
  state.status = freshStatus();
  state.cur = null;
  if (!name) {
    document.title = APP_TITLE;
    $('#editor').replaceChildren(welcome());
    return;
  }
  const known = state.collections.find((c) => c.name === name);
  document.title = `${known ? sectionLabel(known) : 'Section'} · ${APP_TITLE}`;
  $('#editor').replaceChildren(skeleton());
  try {
    const res = await api('GET', `/api/content?name=${encodeURIComponent(name)}`);
    if (state.lastHash !== (location.hash || '#/')) return; // she opened another section meanwhile
    state.cur = { ...res, uploads: new Map(), previews: new Map(), snapshot: '' };
    state.cur.snapshot = snapshotOf(state.cur);
    state.dirty = false;
    renderEditor();
    window.scrollTo({ top: 0 });
    focusHeading();
  } catch (e) {
    if (e.code === 'login') return;
    $('#editor').replaceChildren(errorBox(e.message, route));
  }
}

function welcome() {
  return h('div', { class: 'welcome' },
    h('h1', {}, 'Your site, in your hands'),
    h('p', { class: 'lead' }, 'Pick a section on the left. Change what you like, then press Publish. The change shows on the site about a minute later.'));
}

// ---- the editor ---------------------------------------------------------------------------------------

function renderEditor() {
  const cur = state.cur;
  const info = SECTIONS[cur.name];
  const form = h('form', { class: 'form', novalidate: true, onsubmit: (e) => e.preventDefault() });
  buildFields(cur, form);
  const summary = h('div', { class: 'problems', id: 'problems', role: 'alert', hidden: true });
  const conflict = h('div', { class: 'problems conflict', id: 'conflict', role: 'alert', hidden: true });
  const status = h('p', { class: 'js-status status', role: 'status', 'aria-live': 'polite' });
  const publish = h('button', { class: 'btn btn-primary', type: 'button', id: 'publish', onclick: publishNow }, icon('check'), 'Publish');
  $('#editor').replaceChildren(
    h('a', { class: 'back', href: '#/' }, icon('chevron-left'), 'All sections'),
    h('header', { class: 'editor-head' },
      h('h1', {}, info?.label || cur.title),
      (info?.intro || cur.description) ? h('p', { class: 'lead' }, info?.intro || cur.description) : null),
    form,
    summary,
    conflict,
    h('div', { class: 'bar' }, status, publish),
  );
  paintStatus();
}

function buildFields(cur, form) {
  const fields = cur.fields;
  if (cur.name === 'concerts') {
    // Dates first: Megan mostly adds a concert. The page wording sits below, folded away.
    const listKeys = ['concerts', 'archive'];
    const lists = fields.filter((f) => listKeys.includes(f.key));
    const rest = fields.filter((f) => !listKeys.includes(f.key));
    for (const f of lists) form.append(buildField(f, cur.data, [f.key], cur));
    if (rest.length) {
      const body = h('div', { class: 'wording-body' });
      for (const f of rest) body.append(buildField(f, cur.data, [f.key], cur));
      form.append(h('details', { class: 'wording' }, h('summary', {}, 'Wording on the page'), body));
    }
    return;
  }
  for (const f of fields) form.append(buildField(f, cur.data, [f.key], cur));
}

const pathStr = (path) => path.map((p, i) => (typeof p === 'number' ? `[${p}]` : (i ? '.' : '') + p)).join('');

function labelOf(f, inputId) {
  return h('label', { for: inputId }, f.label, f.required || /optional/i.test(f.label) ? null : h('span', { class: 'optional' }, ' (optional)'));
}

function wrapField(f, inputId, control, extra) {
  return h('div', { class: `field field-${f.widget || f.type}` },
    labelOf(f, inputId),
    f.help && !/^stored as /i.test(f.help) ? h('p', { class: 'help', id: `${inputId}-help` }, f.help) : null,
    control,
    extra,
    h('p', { class: 'error-text', id: `${inputId}-err`, hidden: true }));
}

function buildField(f, obj, path, cur) {
  const id = nextId();
  const dataPath = pathStr(path);
  const describedBy = [f.help ? `${id}-help` : '', `${id}-err`].filter(Boolean).join(' ');
  const common = { id, 'data-path': dataPath, 'aria-describedby': describedBy };
  const set = (v) => { obj[f.key] = v; markDirty(); };
  const hasValue = obj[f.key] !== undefined && obj[f.key] !== null;
  const val = hasValue ? obj[f.key] : '';

  if (f.type === 'object') {
    const box = h('fieldset', { class: 'group' }, h('legend', {}, f.label));
    if (f.help) box.append(h('p', { class: 'help' }, f.help));
    obj[f.key] ??= {};
    for (const sub of f.fields) box.append(buildField(sub, obj[f.key], [...path, sub.key], cur));
    return box;
  }
  if (f.type === 'list') return buildList(f, obj, path, cur);
  if (f.type === 'stringlist') return buildTags(f, obj, path, id);
  if (f.type === 'image') return buildImage(f, obj, path, cur, id);

  if (f.type === 'markdown' || f.type === 'inline-markdown') {
    return wrapField(f, id, buildMarkdown(f, common, val, set));
  }
  if (f.type === 'date') {
    return wrapField(f, id, h('input', { ...common, type: 'date', value: val, oninput: (e) => set(e.target.value) }));
  }
  if (f.type === 'time') {
    const input = h('input', { ...common, type: 'time', value: to24(val), oninput: (e) => set(from24(e.target.value)) });
    return wrapField(f, id, input, !val || to24(val) ? null : h('p', { class: 'help' }, `Saved as "${val}". Pick a time to change it.`));
  }
  if (f.type === 'select') {
    const sel = h('select', { ...common, onchange: (e) => set(e.target.value) },
      !val ? h('option', { value: '' }, 'Choose one') : null,
      ...f.options.map((o) => h('option', { value: o, selected: o === val }, o.charAt(0).toUpperCase() + o.slice(1))));
    return wrapField(f, id, sel);
  }
  if (f.widget === 'textarea' || f.type === 'text') {
    const ta = h('textarea', { ...common, rows: 4, placeholder: f.example || null, oninput: (e) => { set(e.target.value); grow(e.target); } }, val);
    queueMicrotask(() => grow(ta));
    return wrapField(f, id, ta);
  }
  const typeAttr = f.type === 'email' ? 'email' : 'text';
  const input = h('input', {
    ...common, type: typeAttr, value: val, placeholder: f.example ? `For example: ${f.example}` : null,
    inputmode: f.type === 'link' ? 'url' : null, autocomplete: 'off', spellcheck: f.type === 'string' ? null : 'false',
    oninput: (e) => set(e.target.value),
  });
  const extra = f.type === 'file' ? h('p', { class: 'help' }, 'This points at a file that is already on the site. To add a new audio or video file, ask Rémi.') : null;
  return wrapField(f, id, input, extra);
}

function grow(ta) {
  ta.style.height = 'auto';
  ta.style.height = `${Math.min(ta.scrollHeight + 2, 560)}px`;
}

// ---- Markdown box: small toolbar and a live preview ---------------------------------------------------

function buildMarkdown(f, common, val, set) {
  const inlineOnly = f.type === 'inline-markdown';
  const control = inlineOnly
    ? h('input', { ...common, type: 'text', value: val, autocomplete: 'off' })
    : h('textarea', { ...common, rows: 8 }, val);
  const preview = h('div', { class: 'preview', 'aria-label': 'How it will look' });
  const paint = () => {
    const html = md.render(control.value, { inlineOnly });
    preview.innerHTML = html || '<p class="muted">Nothing here yet.</p>';
  };
  const apply = (r) => {
    control.value = r.value;
    control.focus();
    control.setSelectionRange(r.start, r.end);
    set(control.value);
    paint();
    if (!inlineOnly) grow(control);
  };
  const linkRow = h('div', { class: 'link-row', hidden: true });
  const linkErrId = nextId();
  const linkInput = h('input', { type: 'text', inputmode: 'url', placeholder: 'https://', 'aria-label': 'Web address for the link', autocomplete: 'off', 'aria-describedby': linkErrId });
  const linkErr = h('p', { class: 'error-text link-error', id: linkErrId, hidden: true });
  let saved = [0, 0];
  const closeLink = () => {
    linkInput.value = '';
    linkInput.removeAttribute('aria-invalid');
    linkErr.hidden = true;
    linkRow.hidden = true;
  };
  const addLink = () => {
    const url = linkInput.value.trim();
    if (!url) { linkInput.focus(); return; }
    // Same rule as the site: a link the site would drop is refused here, with a reason.
    if (!md.isLink(url)) {
      linkErr.textContent = 'That address won\'t work as a link. Use one that starts with https://, an email link (mailto:), or a page of this site like contact.html.';
      linkErr.hidden = false;
      linkInput.setAttribute('aria-invalid', 'true');
      linkInput.focus();
      return;
    }
    apply(md.link(control.value, saved[0], saved[1], url));
    closeLink();
  };
  linkInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addLink(); }
    if (e.key === 'Escape') { e.preventDefault(); closeLink(); linkBtn.focus(); }
  });
  linkInput.addEventListener('input', () => { linkErr.hidden = true; linkInput.removeAttribute('aria-invalid'); });
  linkRow.append(linkInput, h('button', { class: 'btn', type: 'button', onclick: addLink }, 'Add link'));

  const tool = (name, label, onclick) => h('button', { class: 'icon-btn', type: 'button', title: label, 'aria-label': label, onclick }, icon(name));
  const linkBtn = tool('link', 'Add a link', () => {
    saved = [control.selectionStart, control.selectionEnd];
    if (linkRow.hidden) { linkRow.hidden = false; linkInput.focus(); } else closeLink();
  });
  const bar = h('div', { class: 'md-tools', role: 'toolbar', 'aria-label': 'Text style' },
    !inlineOnly ? tool('bold', 'Bold', () => apply(md.wrap(control.value, control.selectionStart, control.selectionEnd, '**', 'bold text'))) : null,
    tool('italic', 'Italic', () => apply(md.wrap(control.value, control.selectionStart, control.selectionEnd, '*', 'italic text'))),
    linkBtn);
  control.addEventListener('input', () => { set(control.value); paint(); if (!inlineOnly) grow(control); });
  paint();
  queueMicrotask(() => { if (!inlineOnly) grow(control); });
  return h('div', { class: 'md' }, bar, linkRow, linkErr, control, h('div', { class: 'preview-wrap' }, h('p', { class: 'preview-label' }, 'How it will look'), preview));
}

// ---- tags (a plain list of words) --------------------------------------------------------------------

function buildTags(f, obj, path, id) {
  obj[f.key] ??= [];
  const list = obj[f.key];
  const chips = h('ul', { class: 'chips' });
  const paint = () => {
    chips.replaceChildren(...list.map((t, i) => h('li', {},
      h('span', {}, t),
      h('button', { class: 'icon-btn small', type: 'button', 'aria-label': `Remove ${t}`, onclick: () => { list.splice(i, 1); markDirty(); paint(); (chips.querySelectorAll('button')[Math.min(i, list.length - 1)] || input).focus(); } }, icon('x')))));
  };
  const input = h('input', { id, type: 'text', autocomplete: 'off', 'data-path': pathStr(path), placeholder: 'Type one and press Add' });
  const add = () => {
    const v = input.value.trim();
    if (!v) return;
    list.push(v);
    input.value = '';
    markDirty();
    paint();
    input.focus();
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
  paint();
  return wrapField(f, id, h('div', { class: 'tags' }, chips, h('div', { class: 'tag-add' }, input, h('button', { class: 'btn', type: 'button', onclick: add }, icon('plus'), 'Add'))));
}

// ---- images ---------------------------------------------------------------------------------------------

function previewSrc(cur, value) {
  if (!value) return '';
  if (cur.previews.has(value)) return cur.previews.get(value);
  return /^https:\/\//.test(value) ? value : `/${value}`;
}

async function uploadFile(cur, file, onStep) {
  onStep('Shrinking the photo');
  const blob = await shrink(file);
  onStep('Uploading');
  const res = await api('POST', `/api/upload?name=${encodeURIComponent(file.name)}`, blob, { raw: true });
  cur.uploads.set(res.path, { path: res.path, blob: res.blob });
  cur.previews.set(res.path, URL.createObjectURL(blob));
  return res.path;
}

// The description field that goes with a photo field, if the section has one (portrait -> portrait_alt).
function altKeyFor(f, obj) {
  return [`${f.key}_alt`, 'alt'].find((k) => k !== f.key && Object.hasOwn(obj, k)) || null;
}

function buildImage(f, obj, path, cur, id) {
  const thumb = h('img', { class: 'thumb-img', alt: '', hidden: !obj[f.key] });
  const none = h('div', { class: 'thumb-empty', hidden: Boolean(obj[f.key]) }, 'No photo yet');
  const note = h('p', { class: 'help', role: 'status' });
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'visually-hidden', id: `${id}-file`, tabindex: '-1' });
  const pick = h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, icon('image-plus'), obj[f.key] ? 'Replace photo' : 'Choose a photo');
  const paint = () => {
    const src = previewSrc(cur, obj[f.key]);
    thumb.hidden = !src;
    none.hidden = Boolean(src);
    if (src) thumb.src = src;
    pick.replaceChildren(icon('image-plus'), src ? 'Replace photo' : 'Choose a photo');
    thumb.closest('.item')?.dispatchEvent(new CustomEvent('refresh'));
  };
  file.addEventListener('change', async () => {
    const chosen = file.files[0];
    file.value = '';
    if (!chosen) return;
    pick.disabled = true;
    note.classList.remove('is-error');
    const replacing = Boolean(obj[f.key]);
    try {
      const p = await uploadFile(cur, chosen, (t) => { note.textContent = `${t}...`; });
      obj[f.key] = p;
      note.classList.remove('is-error');
      markDirty();
      paint();
      const altKey = replacing ? altKeyFor(f, obj) : null;
      const altInput = altKey && document.querySelector(`[data-path="${CSS.escape(pathStr([...path.slice(0, -1), altKey]))}"]`);
      if (altInput) {
        // A new photo usually needs a new description for people who cannot see it.
        note.replaceChildren('Photo replaced. Update the description so it describes the new photo, then press Publish. ',
          h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { altInput.focus(); altInput.select?.(); } }, 'Edit the description'));
        altInput.closest('.field')?.classList.add('needs-check');
        altInput.addEventListener('input', () => altInput.closest('.field')?.classList.remove('needs-check'), { once: true });
      } else {
        note.textContent = 'Photo added. Press Publish to put it on the site.';
      }
    } catch (e) {
      note.textContent = e.message;
      note.classList.add('is-error');
    } finally {
      pick.disabled = false;
    }
  });
  const remote = f.allowRemote
    ? h('input', {
      type: 'text', 'aria-label': `${f.label}: or paste an image address`, placeholder: 'Or paste an https:// image address', value: /^https:/.test(obj[f.key] || '') ? obj[f.key] : '',
      oninput: (e) => { obj[f.key] = e.target.value.trim(); markDirty(); paint(); },
    })
    : null;
  const hidden = h('input', { type: 'hidden', id, 'data-path': pathStr(path) });
  const box = h('div', { class: 'image-field' },
    h('div', { class: 'thumb' }, thumb, none),
    h('div', { class: 'image-actions' }, pick, file, hidden, remote, note));
  paint();
  const el = wrapField(f, `${id}-file`, box);
  el.querySelector('label').addEventListener('click', (e) => e.preventDefault());
  return el;
}

// ---- lists ------------------------------------------------------------------------------------------------

function itemTitle(f, item, i) {
  const v = item[f.itemLabel] || item.title || item.label || item.alt;
  return v ? String(v) : (ADD_WORDS[f.key] ? `New ${ADD_WORDS[f.key].replace(/^an? /, '')}` : 'New entry');
}

function firstImageField(f) {
  return f.fields.find((x) => x.type === 'image');
}

function buildList(f, obj, path, cur) {
  obj[f.key] ??= [];
  const arr = obj[f.key];
  const box = h('div', { class: `list list-${f.key}` });
  const items = h('div', { class: 'items' });
  const grouped = cur.name === 'concerts' && f.key === 'concerts';
  const imageFirst = f.fields[0]?.type === 'image';

  // After Move, Remove or Undo the list is drawn again; focus goes to the same control on the moved
  // item, the next item, or the Add button, never back to the top of the page.
  let focusNext = null;
  const restoreFocus = () => {
    const want = focusNext;
    focusNext = null;
    if (!want) return;
    const el = [...items.querySelectorAll(':scope > .item')].find((x) => x.megItem === want.item);
    const target = el && (el.querySelector(`:scope > .item-head [data-act="${want.act}"]:not(:disabled)`) || el.querySelector(':scope > .item-head .item-toggle'));
    (target || box.querySelector(':scope > .add-row button'))?.focus();
  };
  const repaint = (want) => { focusNext = want || null; paintAll(); restoreFocus(); };

  const paintAll = () => {
    items.replaceChildren();
    if (!arr.length) {
      items.append(h('p', { class: 'state state-empty' }, `Nothing here yet. Use "Add ${addWord(f)}" to start.`));
      return;
    }
    const order = arr.map((_, i) => i);
    const make = (i) => buildItem(f, arr, i, path, cur, { move: !grouped, repaint });
    if (grouped) {
      const now = today();
      const up = order.filter((i) => !arr[i].date || arr[i].date >= now).sort((a, b) => (arr[a].date || '0000').localeCompare(arr[b].date || '0000'));
      const past = order.filter((i) => arr[i].date && arr[i].date < now).sort((a, b) => arr[b].date.localeCompare(arr[a].date));
      items.append(h('h3', { class: 'group-title' }, 'Coming up'));
      items.append(...(up.length ? up.map(make) : [h('p', { class: 'state state-empty' }, 'No upcoming concerts. Use "Add a concert" to add one.')]));
      if (past.length) {
        items.append(h('h3', { class: 'group-title' }, 'Already happened'));
        items.append(...past.map(make));
      }
    } else {
      items.append(...order.map(make));
    }
  };

  const addBlank = (preset = {}) => {
    const blank = {};
    for (const sub of f.fields) {
      if (sub.type === 'object') blank[sub.key] = {};
      else if (sub.type === 'list' || sub.type === 'stringlist') blank[sub.key] = [];
      else blank[sub.key] = '';
    }
    Object.assign(blank, preset);
    if (grouped) arr.unshift(blank); else arr.push(blank);
    state.openNext = blank;
    markDirty();
    paintAll();
    const el = items.querySelector('[data-new="1"]');
    el?.scrollIntoView({ block: 'center' });
    el?.querySelector('input, textarea, select')?.focus({ preventScroll: true });
    return blank;
  };

  let addControl;
  if (imageFirst) {
    const file = h('input', { type: 'file', multiple: true, accept: 'image/jpeg,image/png,image/webp', class: 'visually-hidden', tabindex: '-1' });
    const note = h('p', { class: 'help', role: 'status' });
    file.addEventListener('change', async () => {
      const chosen = [...file.files];
      file.value = '';
      for (const [n, one] of chosen.entries()) {
        try {
          note.textContent = `Adding photo ${n + 1} of ${chosen.length}...`;
          const p = await uploadFile(cur, one, () => {});
          addBlank({ [f.fields[0].key]: p });
        } catch (e) {
          note.textContent = e.message;
          return;
        }
      }
      note.textContent = chosen.length ? 'Photos added. Add a description to each, then press Publish.' : '';
    });
    addControl = h('div', { class: 'add-row' }, h('button', { class: 'btn', type: 'button', onclick: () => file.click() }, icon('image-plus'), `Add ${addWord(f)}`), file, note);
  } else {
    addControl = h('div', { class: 'add-row' }, h('button', { class: grouped ? 'btn btn-primary' : 'btn', type: 'button', onclick: () => addBlank() }, icon('plus'), `Add ${addWord(f)}`));
  }

  box.append(
    ...[
      h('div', { class: 'list-head' }, h('h2', {}, f.label), f.help ? h('p', { class: 'help' }, f.help) : null),
      grouped ? addControl : null,
      items,
      grouped ? null : addControl,
    ].filter(Boolean),
  );
  paintAll();
  return box;
}

function buildItem(f, arr, i, path, cur, { move, repaint }) {
  const item = arr[i];
  const isNew = state.openNext === item;
  if (isNew) state.openNext = null;
  const imgField = firstImageField(f);
  const body = h('div', { class: 'item-body', hidden: !isNew && arr.length > 3, id: nextId() });
  const open = isNew || arr.length <= 3;
  const thumb = imgField ? h('img', { class: 'mini', alt: '', hidden: true }) : null;
  const title = h('span', { class: 'item-title' });
  const sub = h('span', { class: 'item-sub' });
  const toggle = h('button', { class: 'item-toggle', type: 'button', 'aria-expanded': String(open), 'aria-controls': body.id },
    thumb, h('span', { class: 'item-text' }, title, sub), icon('chevron-left'));
  const refresh = () => {
    title.textContent = itemTitle(f, item, i);
    sub.textContent = item.date ? humanDate(item.date) + (item.time ? `, ${item.time}` : '') : (item.date_text || '');
    if (thumb) {
      const src = previewSrc(cur, item[imgField.key]);
      thumb.hidden = !src;
      if (src) thumb.src = src;
    }
  };
  toggle.addEventListener('click', () => {
    const next = body.hidden;
    body.hidden = !next;
    toggle.setAttribute('aria-expanded', String(next));
  });
  const btn = (name, label, fn, disabled, act) => h('button', { class: 'icon-btn', type: 'button', title: label, 'aria-label': `${label}: ${itemTitle(f, item, i)}`, 'data-act': act, disabled: disabled || null, onclick: fn }, icon(name));
  const shift = (d) => {
    [arr[i], arr[i + d]] = [arr[i + d], arr[i]];
    markDirty();
    repaint({ item, act: d < 0 ? 'up' : 'down' });
  };
  const remove = () => {
    // The item shown after this one (or before it, if it was the last) gets the focus.
    const sibling = (dir) => { let x = el[dir]; while (x && !x.classList?.contains('item')) x = x[dir]; return x; };
    const next = sibling('nextElementSibling') || sibling('previousElementSibling');
    arr.splice(i, 1);
    markDirty();
    repaint(next ? { item: next.megItem, act: 'toggle' } : { item: null });
    undoToast(`Removed "${itemTitle(f, item, i)}".`, () => {
      arr.splice(i, 0, item);
      markDirty();
      repaint({ item, act: 'toggle' });
    });
  };
  const tools = h('div', { class: 'item-tools' },
    move ? btn('arrow-up', 'Move up', () => shift(-1), i === 0, 'up') : null,
    move ? btn('arrow-down', 'Move down', () => shift(1), i === arr.length - 1, 'down') : null,
    btn('trash-2', 'Remove', remove, false, 'remove'));
  for (const sub2 of f.fields) body.append(buildField(sub2, item, [...path, i, sub2.key], cur));
  const el = h('div', { class: 'item', 'data-new': isNew ? '1' : null }, h('div', { class: 'item-head' }, toggle, tools), body);
  el.megItem = item;
  body.addEventListener('input', refresh);
  body.addEventListener('change', refresh);
  el.addEventListener('refresh', refresh);
  refresh();
  return el;
}

// ---- toast with undo ----------------------------------------------------------------------------------------

let toastTimer;
function undoToast(text, undo) {
  const t = $('#toast');
  clearTimeout(toastTimer);
  t.replaceChildren(h('span', {}, text), h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => { undo(); t.hidden = true; } }, 'Undo'));
  t.hidden = false;
  toastTimer = setTimeout(() => { t.hidden = true; }, 9000);
}

// ---- status line, publishing, "Live on the site" -------------------------------------------------------------

function setStatus(kind, text = '', href = null) {
  state.status = { kind, text, href };
  paintStatus();
}

function paintStatus() {
  const s = state.status;
  const texts = {
    idle: state.cur ? 'Everything here is published.' : '',
    unchanged: 'Nothing has changed, so there was nothing to publish.',
    dirty: s.text || 'You have changes that are not published yet.',
    saving: 'Publishing...',
    saved: s.text,
    live: s.text,
    error: s.text,
  };
  document.querySelectorAll('.js-status').forEach((el) => {
    el.className = `js-status status status-${s.kind}`;
    el.replaceChildren();
    if (s.kind === 'live') el.append(icon('check'));
    if (s.kind === 'error') el.append(icon('circle-alert'));
    el.append(document.createTextNode(texts[s.kind] ?? ''));
    if (s.kind === 'live' && s.href) el.append(' ', h('a', { href: s.href, target: '_blank', rel: 'noopener' }, 'See the page'));
  });
  const btn = $('#publish');
  if (btn) btn.disabled = s.kind === 'saving' || Boolean(state.problem);
}

// Waits until the site shows this save (see isLive in time.js), for this section only.
async function watchLive(cur, commit, committed, href) {
  const mine = ++state.watch;
  const started = Date.now();
  const mineStill = () => mine === state.watch && state.cur === cur;
  while (mineStill() && Date.now() - started < 8 * 60 * 1000) {
    await new Promise((r) => setTimeout(r, 3000));
    if (!mineStill()) return;
    try {
      const r = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      const v = await r.json();
      if (isLive(v, commit, committed)) {
        if (mineStill() && state.status.kind === 'saved') setStatus('live', 'Live on the site.', href);
        return;
      }
    } catch { /* keep waiting */ }
  }
  if (mineStill() && state.status.kind === 'saved') setStatus('saved', 'Saved. The site is taking longer than usual to update. It should appear in a few minutes.');
}

// The same checks the server makes (admin/rules.js), before anything is sent.
function localProblems(cur) {
  return checkFields(cur.data, cur.fields, cur.name, []).map(parseProblem);
}

// "concerts[1].date" -> "Concerts, number 2, Date"
function friendlyPath(fields, path) {
  const tokens = path.split(/\.|(?=\[)/).filter(Boolean);
  const parts = [];
  let level = fields;
  for (const t of tokens) {
    const idx = /^\[(\d+)\]$/.exec(t);
    if (idx) { parts.push(`number ${Number(idx[1]) + 1}`); continue; }
    const f = level?.find((x) => x.key === t);
    if (!f) { parts.push(t); continue; }
    parts.push(f.label);
    level = f.fields || null;
  }
  return parts.join(', ');
}

function clearProblems() {
  document.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
  document.querySelectorAll('.field .error-text').forEach((el) => { el.hidden = true; el.textContent = ''; });
  const s = $('#problems');
  if (s) { s.hidden = true; s.replaceChildren(); }
}

function reveal(el) {
  let p = el.closest('.item-body');
  while (p) {
    if (p.hidden) {
      p.hidden = false;
      p.parentElement.querySelector('.item-toggle')?.setAttribute('aria-expanded', 'true');
    }
    p = p.parentElement?.closest('.item-body');
  }
  el.closest('details')?.setAttribute('open', '');
}

function showProblems(list) {
  const cur = state.cur;
  const box = $('#problems');
  const links = [];
  for (const p of list) {
    const target = document.querySelector(`[data-path="${CSS.escape(p.path)}"]`);
    const label = friendlyPath(cur.fields, p.path);
    if (target) {
      reveal(target);
      target.setAttribute('aria-invalid', 'true');
      const err = document.getElementById(`${target.id}-err`) || target.closest('.field')?.querySelector('.error-text');
      if (err) { err.textContent = p.message; err.hidden = false; }
    }
    links.push(h('li', {}, h('a', { href: '#', onclick: (e) => { e.preventDefault(); target?.scrollIntoView({ block: 'center' }); target?.focus?.(); } }, label), `: ${p.message}`));
  }
  box.replaceChildren(h('p', {}, 'A few things need a look before this can be published:'), h('ul', {}, ...links.slice(0, 8)));
  box.hidden = false;
  const first = document.querySelector('[aria-invalid="true"]');
  first?.scrollIntoView({ block: 'center' });
}

function showConflict(cur) {
  const box = $('#conflict');
  if (!box) return;
  const reload = () => {
    if (state.cur === cur && state.dirty && !confirm('Reloading shows the version that is saved now. Your changes in this section will be lost. Reload?')) return;
    state.dirty = false;
    route();
  };
  box.replaceChildren(
    h('p', {}, 'Someone else saved this section while you were editing, so your changes were not published. They are still in the form: copy anything you want to keep, then reload this section to see the saved version.'),
    h('button', { class: 'btn', type: 'button', onclick: reload }, icon('rotate-cw'), 'Reload this section'));
  box.hidden = false;
  box.scrollIntoView({ block: 'center' });
}

function hideConflict() {
  const box = $('#conflict');
  if (box) { box.hidden = true; box.replaceChildren(); }
}

async function publishNow() {
  const cur = state.cur;
  if (!cur || state.status.kind === 'saving') return;
  clearProblems();
  hideConflict();
  const problems = localProblems(cur);
  if (problems.length) {
    showProblems(problems);
    setStatus('error', 'Some fields need a look before this can be published.');
    return;
  }
  // A copy taken now is what gets sent (concerts soonest first); `order` maps server problems back.
  const { data: sent, order } = forSaving(cur.name, cur.data);
  const sentSnapshot = snapshot(cur.name, sent);
  const sentUploads = [...cur.uploads.values()];
  setStatus('saving');
  try {
    const res = await api('PUT', `/api/content?name=${encodeURIComponent(cur.name)}`, { data: sent, head: cur.head, uploads: sentUploads });
    if (state.cur !== cur) return; // she has opened another section since
    cur.head = res.head;
    cur.snapshot = sentSnapshot; // what the server holds now
    for (const u of sentUploads) cur.uploads.delete(u.path);
    // Anything typed while it was publishing is not in this save, so it stays "not published".
    const next = afterSave({ sentSnapshot, nowSnapshot: snapshotOf(cur), unchanged: res.unchanged });
    state.dirty = next.dirty;
    const href = SECTIONS[cur.name]?.page || '/';
    if (next.rerender) cur.data = sent; // the saved order, so the form matches the file
    setStatus(next.kind, next.text, next.watch ? href : null);
    if (next.rerender) renderEditor();
    if (next.watch) watchLive(cur, res.commit, res.committed, href);
  } catch (e) {
    if (state.cur !== cur) return;
    const next = afterSaveError(e);
    if (next.resume) state.resume = cur; // the sign-in form is showing; the edits come back after it
    setStatus(next.kind, next.text);
    if (next.conflict) showConflict(cur);
    if (next.problems) showProblems(e.problems.map(parseProblem).map((p) => ({ ...p, path: toFormPath(p.path, order) })));
  }
}

// ---- go ------------------------------------------------------------------------------------------------------------

fillIcons();
start().catch(() => showLogin());
