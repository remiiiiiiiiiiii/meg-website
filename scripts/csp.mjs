// The public pages' Content-Security-Policy, read from vercel.json (the one place it is written), and the
// checks that keep it honest. Used by scripts/build.mjs (which stops the build when a page has an inline
// script the policy does not allow) and by tests/csp-public.test.js.
//
// Why hashes in vercel.json rather than a generated vercel.json: Vercel reads vercel.json before the build
// runs, so a file written by the build would not be used for that deploy. The one inline script left (BOOT in
// src/templates/layout.mjs) is fixed code that does not depend on content, so its hash only changes when the
// code does, and then the build fails and names the hash to put in vercel.json. Content (the video list) goes
// into a JSON data block, which the browser never runs, so Megan's edits never touch the policy.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const PUBLIC_SOURCE = '/((?!admin).*)';

export function readVercel(file = path.join(root, 'vercel.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/** The header value for `key` on the rule whose source is `source`, or ''. */
export function headerValue(vercel, source, key) {
  const rule = (vercel.headers || []).find((h) => h.source === source);
  return rule?.headers.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value || '';
}

export const publicCsp = (vercel = readVercel()) => headerValue(vercel, PUBLIC_SOURCE, 'Content-Security-Policy');

/** 'a b; c d' -> { a: ['b'], c: ['d'] } */
export function directives(csp) {
  return Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).filter((d) => d[0]).map(([k, ...v]) => [k, v]));
}

/** 'sha256-...' for each inline script the browser would run (JSON data blocks and src= scripts are skipped). */
export function inlineScriptHashes(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = /\btype\s*=\s*"([^"]*)"/i.exec(attrs)?.[1]?.trim().toLowerCase();
    if (type && !['text/javascript', 'module', 'application/javascript'].includes(type)) continue;
    out.push(`'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  }
  return out;
}

/** Does a CSP source list allow this absolute URL? Handles 'self' (as `self`), scheme-only and *.host sources. */
export function allows(list, url, self = 'https://self.invalid') {
  const u = new URL(url, self);
  return list.some((s) => {
    if (s === "'self'") return u.origin === new URL(self).origin;
    if (/^[a-z][a-z0-9+.-]*:$/i.test(s)) return u.protocol === s.toLowerCase();
    const m = /^(?:(https?):\/\/)?(\*\.)?([^/:]+)$/i.exec(s);
    if (!m) return false;
    if (m[1] && u.protocol !== `${m[1].toLowerCase()}:`) return false;
    return m[2] ? u.hostname.endsWith(`.${m[3]}`) : u.hostname === m[3].toLowerCase();
  });
}

/** Problems: inline scripts in the built pages whose hash the policy does not list. */
export function inlineScriptProblems(distDir, csp = publicCsp()) {
  const allowed = new Set(directives(csp)['script-src'] || []);
  const problems = [];
  for (const f of fs.readdirSync(distDir).filter((f) => f.endsWith('.html'))) {
    for (const h of inlineScriptHashes(fs.readFileSync(path.join(distDir, f), 'utf8'))) {
      if (!allowed.has(h)) problems.push(`${f}: an inline script with hash ${h} is not in script-src of vercel.json (${PUBLIC_SOURCE})`);
    }
  }
  return [...new Set(problems)];
}

/** Warnings: remote addresses the content uses that the policy would block (a new cover host, a form service). */
export function contentHostProblems(ctx, csp = publicCsp()) {
  const d = directives(csp);
  const out = [];
  for (const x of ctx.recordings?.orchestral || []) {
    if (/^https?:/i.test(x.cover || '') && !allows(d['img-src'] || [], x.cover)) out.push(`recordings.orchestral cover ${new URL(x.cover).host} is not in img-src`);
  }
  const ep = ctx.contact?.form_endpoint;
  if (ep && /^https?:/i.test(ep)) {
    if (!allows(d['connect-src'] || [], ep)) out.push(`contact.form_endpoint ${new URL(ep).host} is not in connect-src`);
    if (!allows(d['form-action'] || [], ep)) out.push(`contact.form_endpoint ${new URL(ep).host} is not in form-action`);
  }
  return [...new Set(out)];
}
