// Which collections exist, validation, and the exact text that gets saved.
import fs from 'node:fs';
import { validate } from '../../scripts/validate-content.mjs';
import { ApiError } from './http.js';

let cached;
export function loadSchema() {
  if (!cached) cached = JSON.parse(fs.readFileSync(new URL('../../content/schema.json', import.meta.url), 'utf8'));
  return cached;
}

export function collectionNames(schema = loadSchema()) {
  return Object.keys(schema.files);
}

// Only names that are keys of the schema are accepted, so a name can never reach the file system unchecked.
export function assertCollection(name, schema = loadSchema()) {
  if (typeof name !== 'string' || !/^[a-z][a-z0-9-]{0,40}$/.test(name) || !Object.hasOwn(schema.files, name)) {
    throw new ApiError(404, 'unknown', "That section doesn't exist.");
  }
  return schema.files[name];
}

export function collectionPath(name) {
  return `content/${name}.json`;
}

export function describeCollections(schema = loadSchema()) {
  return collectionNames(schema).map((name) => ({
    name,
    title: schema.files[name].title,
    description: schema.files[name].description || '',
  }));
}

// Puts keys in schema order so saved files read the same way every time.
export function normalize(value, fields) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const out = {};
  for (const f of fields) {
    if (!Object.hasOwn(value, f.key)) continue;
    const v = value[f.key];
    if (f.type === 'object') out[f.key] = normalize(v, f.fields);
    else if (f.type === 'list' && Array.isArray(v)) out[f.key] = v.map((item) => normalize(item, f.fields));
    else out[f.key] = v;
  }
  return out;
}

export function serialize(name, data, schema = loadSchema()) {
  return JSON.stringify(normalize(data, schema.files[name].fields), null, 2) + '\n';
}

// An absolute https:// address for an image field that may be remote (allowRemote in the schema).
// Protocol-relative (//host), other schemes, backslashes, spaces and control characters are refused.
export function isRemoteImage(v) {
  if (typeof v !== 'string' || !/^https:\/\/[^/\\]/i.test(v) || /[\\\s\u0000-\u001f\u007f]/.test(v)) return false;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && Boolean(u.hostname) && !u.username && !u.password;
  } catch {
    return false;
  }
}

// Extra checks on top of validate(): file paths must stay inside assets/ and be plain.
function pathProblems(value, fields, where, out) {
  if (!value || typeof value !== 'object') return;
  for (const f of fields) {
    const v = value[f.key];
    if (v === undefined || v === null) continue;
    if ((f.type === 'image' || f.type === 'file') && typeof v === 'string') {
      if (f.type === 'image' && f.allowRemote && /^https:/i.test(v)) {
        if (!isRemoteImage(v)) out.push(`${where}.${f.key}: that image address is not allowed`);
        continue;
      }
      if (/(^|\/)\.\.?(\/|$)|\\|\/\/|%2e|%2f|[\u0000-\u001f]/i.test(v) || v.startsWith('/')) out.push(`${where}.${f.key}: that file name is not allowed`);
    } else if (f.type === 'object') pathProblems(v, f.fields, `${where}.${f.key}`, out);
    else if (f.type === 'list' && Array.isArray(v)) v.forEach((item, i) => pathProblems(item, f.fields, `${where}.${f.key}[${i}]`, out));
  }
}

export function checkContent(name, data, schema = loadSchema()) {
  const errors = validate(name, data, schema);
  if (!errors.length) pathProblems(data, schema.files[name].fields, name, errors);
  return errors;
}

// Every string in the data, to find which uploaded images are still in use.
export function allStrings(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => allStrings(v, out));
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => allStrings(v, out));
  return out;
}

export const UPLOAD_DIR = 'assets/img/uploads';
export const UPLOAD_PATH = /^assets\/img\/uploads\/[a-z0-9-]{1,60}\.(jpg|png|webp)$/;
