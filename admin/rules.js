// Content rules shared by the admin (in the browser), the admin API and the site build (in Node).
// Its one import is the copy of marked in admin/vendor, the same file the site build renders Markdown
// with, so it runs in both places. scripts/validate-content.mjs wraps checkFields().
import { Marked, Lexer } from './vendor/marked.esm.js';
//
// Each problem is a readable string with the field path, e.g. "concerts[1].date: must be a real date like 2026-07-04".

// The site's own clock. Megan lives in Hong Kong, so "today" (which concerts are still coming up)
// is the date in Hong Kong for the admin, the build and the public page script alike.
export const SITE_ZONE = 'Asia/Hong_Kong';

// Longest text a field may hold: one line, and several paragraphs.
export const MAX_LINE = 500;
export const MAX_LONG = 20000;

// The pages the build makes. A link to "a page of this site" must be one of these.
export const PAGES = ['index', 'album', 'biography', 'contact', 'discography', 'gallery', 'listen', 'press', 'schedule', 'teaching', 'video'];

/** 'YYYY-MM-DD' for the given moment in the given time zone. */
export function todayIn(zone = SITE_ZONE, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** True for a date that exists on the calendar, written YYYY-MM-DD (2026-02-30 is false). */
export function isRealDate(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v));
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1) return false;
  return d <= new Date(Date.UTC(y, mo, 0)).getUTCDate();
}

/** True for a time on the clock written "h:mm am" or "h:mm pm" (1 to 12, 00 to 59). */
export function isRealTime(v) {
  const m = /^(\d{1,2}):(\d{2}) (am|pm)$/.exec(String(v));
  if (!m) return false;
  const hr = Number(m[1]);
  return hr >= 1 && hr <= 12 && Number(m[2]) <= 59;
}

// A few character references, decoded so a link is checked as the browser will read it
// ("javascript&#58;..." is "javascript:..."). Anything else stays as typed and is escaped on output.
export function decodeEntities(s) {
  return String(s).replace(/&(#\d{1,7}|#[xX][0-9a-fA-F]{1,6}|amp|lt|gt|quot|apos|colon|tab|newline);?/g, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    }
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", colon: ':', tab: '\t', newline: '\n' }[e];
  });
}

/**
 * What a link field (and a link inside Markdown) may hold: an http(s) address, mailto:, tel:, '#',
 * a page of this site such as contact.html or contact.html#form, or a file under assets/.
 * Refused: javascript:, data:, any other scheme, //host, https:///host, backslashes, spaces.
 */
export function isLink(v) {
  const s = String(v);
  if (/[\s\\\u0000-\u001f\u007f]/.test(s)) return false;
  if (/^https?:/i.test(s)) {
    // Exactly two slashes and then the host. The browser reads https:///host as https://host, but the
    // check is on what was typed, so the site and the admin never disagree on it.
    if (!/^https?:\/\/[^/]/i.test(s)) return false;
    try { return Boolean(new URL(s).hostname); } catch { return false; }
  }
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(s)) return true;
  if (/^tel:\+?[0-9().-]{3,}$/i.test(s)) return true;
  if (/^#([A-Za-z][\w-]*)?$/.test(s)) return true;
  if (new RegExp(`^(${PAGES.join('|')})\\.html(#[A-Za-z][\\w-]*)?$`).test(s)) return true;
  return /^assets\/[A-Za-z0-9_\-./]+$/.test(s) && !/(^|\/)\.\.?(\/|$)|\/\//.test(s);
}

/**
 * The address a Markdown link points at on the site, or null when the link keeps only its words.
 * It is isLink() on the address as the browser will read it (character references decoded), so the
 * check before saving and the site build accept exactly the same links. Used by the site build and
 * the admin preview.
 */
export function safeHref(url) {
  const u = decodeEntities(String(url ?? '')).trim();
  return u && isLink(u) ? u : null;
}

const LINK_HELP = 'use an https:// address, mailto:, or a page of this site like contact.html';

// Names the browser treats as HTML (and SVG or MathML) tags. <Bb> in "<Bb> major" is not one of them,
// so it is left alone; the site shows every tag as plain text either way.
const ELEMENTS = new Set(('a abbr acronym address applet area article aside audio b base basefont bdi bdo bgsound big '
  + 'blink blockquote body br button canvas caption center cite code col colgroup data datalist dd del details dfn '
  + 'dialog dir div dl dt em embed fieldset figcaption figure font footer form frame frameset h1 h2 h3 h4 h5 h6 head '
  + 'header hgroup hr html i iframe image img input ins isindex kbd keygen label legend li link listing main map mark '
  + 'marquee math menu menuitem meta meter multicol nav nextid nobr noembed noframes noscript object ol optgroup '
  + 'option output p param picture plaintext portal pre progress q rb rp rt rtc ruby s samp script search section '
  + 'select slot small source spacer span strike strong style sub summary sup svg table tbody td template textarea '
  + 'tfoot th thead time title tr track tt u ul var video wbr xmp').split(' '));

// Is the text of one of marked's html tokens something Megan would have typed as HTML code?
// Comments, <!...> and <?...?>, a known tag name, a custom element (a name with -) or a tag with attributes.
function isHtmlCode(raw) {
  if (/<[!?]/.test(raw)) return true;
  for (const m of raw.matchAll(/<\/?([A-Za-z][A-Za-z0-9-]*)([^>]*)>?/g)) {
    if (ELEMENTS.has(m[1].toLowerCase()) || m[1].includes('-') || /[^\s/]/.test(m[2])) return true;
  }
  return false;
}

const walker = new Marked();

/**
 * Problems in a Markdown text: HTML code (the site shows it as plain text) and links that are not allowed.
 * It reads the text with marked, the same parser the site build uses, and looks at its html and link
 * tokens, so "is this HTML?" and "is this a link?" get the same answer here as on the site.
 * `inline` is for one-line fields, which the site renders inline (no paragraphs, no [1]: references).
 */
export function markdownProblems(src, { inline = false } = {}) {
  const out = [];
  const text = String(src ?? '').trim();
  const tokens = inline ? Lexer.lexInline(text) : Lexer.lex(text);
  let html = false;
  const bad = [];
  walker.walkTokens(tokens, (t) => {
    if (t.type === 'html' && isHtmlCode(t.raw)) html = true;
    if (t.type === 'link' && !safeHref(t.href)) bad.push(decodeEntities(t.href));
  });
  if (html) out.push('has HTML code in it (like <b> or <script>). Remove it and use the buttons above the box instead');
  for (const href of new Set(bad)) out.push(`has a link to "${href.slice(0, 80)}" that won't work. For a link, ${LINK_HELP}`);
  return out;
}

function describePattern(f) {
  if (f.pattern === '^[A-Za-z0-9_-]{11}$') return `must be exactly 11 letters, numbers, - or _${f.example ? `, like ${f.example}` : ''}`;
  return f.example ? `must look like ${f.example}` : 'wrong format';
}

const isBlank = (v) => v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && v.length === 0);

/** Checks a group of fields; pushes "path: problem" strings onto errors. */
export function checkFields(obj, fields, path, errors) {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    errors.push(`${path}: must be a group of fields`);
    return errors;
  }
  const known = new Set(fields.map((f) => f.key));
  for (const k of Object.keys(obj)) if (!known.has(k)) errors.push(`${path}.${k}: unknown field`);
  for (const f of fields) checkField(obj[f.key], f, `${path}.${f.key}`, errors);
  return errors;
}

function checkField(v, f, path, errors) {
  if (isBlank(v)) {
    if (f.required) errors.push(`${path}: needs an answer`);
    return;
  }
  const str = () => typeof v === 'string' || (errors.push(`${path}: must be text`), false);
  const long = f.type === 'text' || f.type === 'markdown';
  if (typeof v === 'string' && v.length > (long ? MAX_LONG : MAX_LINE)) {
    errors.push(`${path}: is too long (${v.length} characters, at most ${long ? MAX_LONG : MAX_LINE})`);
    return;
  }
  switch (f.type) {
    case 'string': case 'inline-markdown':
      if (!str()) break;
      if (f.pattern && !new RegExp(f.pattern).test(v)) errors.push(`${path}: ${describePattern(f)}`);
      if (/\n/.test(v) && f.type === 'string') errors.push(`${path}: must be a single line`);
      if (f.type === 'inline-markdown') markdownProblems(v, { inline: true }).forEach((p) => errors.push(`${path}: ${p}`));
      break;
    case 'text': str(); break;
    case 'markdown':
      if (str()) markdownProblems(v).forEach((p) => errors.push(`${path}: ${p}`));
      break;
    case 'date':
      if (str() && !isRealDate(v)) errors.push(`${path}: must be a real date like 2026-07-04`);
      break;
    case 'time':
      if (str() && (!isRealTime(v) || (f.pattern && !new RegExp(f.pattern).test(v)))) errors.push(`${path}: must be a time like 7:30 pm`);
      break;
    case 'link':
      if (str() && !isLink(v)) errors.push(`${path}: won't work as a link. ${LINK_HELP[0].toUpperCase()}${LINK_HELP.slice(1)}`);
      break;
    case 'email':
      if (str() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) errors.push(`${path}: must be an email address`);
      break;
    case 'image':
      if (str() && !(/^assets\/img\/[^\s]+$/.test(v) || (f.allowRemote && /^https:\/\/\S+$/i.test(v)))) errors.push(`${path}: must be a file under assets/img/`);
      break;
    case 'file':
      if (str() && !/^assets\/(audio|video)\/[^\s]+$/.test(v)) errors.push(`${path}: must be a file under assets/audio/ or assets/video/`);
      break;
    case 'select':
      if (str() && !f.options.includes(v)) errors.push(`${path}: must be one of ${f.options.join(', ')}`);
      break;
    case 'stringlist': {
      if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || !x.trim())) { errors.push(`${path}: must be a list of text`); break; }
      if (f.minItems && v.length < f.minItems) errors.push(`${path}: needs at least ${f.minItems}`);
      if (v.some((x) => x.length > MAX_LINE)) errors.push(`${path}: one of them is too long (at most ${MAX_LINE} characters)`);
      const seen = new Set();
      for (const x of v) {
        const k = x.trim().toLowerCase();
        if (seen.has(k)) errors.push(`${path}: "${x.trim()}" is in the list twice`);
        seen.add(k);
      }
      break;
    }
    case 'list':
      if (!Array.isArray(v)) { errors.push(`${path}: must be a list`); break; }
      if (f.minItems && v.length < f.minItems) errors.push(`${path}: needs at least ${f.minItems}`);
      if (f.maxItems && v.length > f.maxItems) errors.push(`${path}: at most ${f.maxItems}`);
      v.forEach((item, i) => checkFields(item, f.fields, `${path}[${i}]`, errors));
      break;
    case 'object':
      checkFields(v, f.fields, path, errors);
      break;
    default:
      errors.push(`${path}: schema has unknown type ${f.type}`);
  }
}
