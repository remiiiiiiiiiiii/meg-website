// Validates content against content/schema.json.
// Used by the build and importable by the admin API:
//   import { validate } from './validate-content.mjs'
//   const errors = validate('concerts', data, schema)   // [] when valid
// Each error is a readable string with the field path, e.g. "concerts[1].date: must be a date like 2026-07-04".

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const LINK = /^(https?:\/\/\S+|mailto:\S+|#|[A-Za-z0-9_\-./]+(\?[^\s]*)?(#[^\s]*)?)$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validate(name, data, schema) {
  const spec = schema.files[name];
  if (!spec) return [`${name}: not a known content file`];
  const errors = [];
  checkObject(data, spec.fields, name, errors);
  return errors;
}

function checkObject(obj, fields, path, errors) {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    errors.push(`${path}: must be a group of fields`);
    return;
  }
  const known = new Set(fields.map((f) => f.key));
  for (const k of Object.keys(obj)) if (!known.has(k)) errors.push(`${path}.${k}: unknown field`);
  for (const f of fields) checkField(obj[f.key], f, `${path}.${f.key}`, errors);
}

function checkField(v, f, path, errors) {
  const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
  if (empty) {
    if (f.required) errors.push(`${path}: required`);
    return;
  }
  const str = () => typeof v === 'string' || (errors.push(`${path}: must be text`), false);
  switch (f.type) {
    case 'string': case 'inline-markdown':
      if (str() && f.pattern && !new RegExp(f.pattern).test(v)) errors.push(`${path}: wrong format`);
      if (typeof v === 'string' && /\n/.test(v) && f.type === 'string') errors.push(`${path}: must be a single line`);
      break;
    case 'text': case 'markdown': str(); break;
    case 'date':
      if (str() && (!DATE.test(v) || Number.isNaN(Date.parse(v)))) errors.push(`${path}: must be a date like 2026-07-04`);
      break;
    case 'time':
      if (str() && !new RegExp(f.pattern || '^\\d{1,2}:\\d{2} (am|pm)$').test(v)) errors.push(`${path}: must be a time like 7:30 pm`);
      break;
    case 'link':
      if (str() && !LINK.test(v)) errors.push(`${path}: must be an https:// address or a page of this site`);
      break;
    case 'email':
      if (str() && !EMAIL.test(v)) errors.push(`${path}: must be an email address`);
      break;
    case 'image':
      if (str() && !(/^assets\/img\/[^\s]+$/.test(v) || (f.allowRemote && /^https:\/\/\S+$/.test(v)))) errors.push(`${path}: must be a file under assets/img/`);
      break;
    case 'file':
      if (str() && !/^assets\/(audio|video)\/[^\s]+$/.test(v)) errors.push(`${path}: must be a file under assets/audio/ or assets/video/`);
      break;
    case 'select':
      if (str() && !f.options.includes(v)) errors.push(`${path}: must be one of ${f.options.join(', ')}`);
      break;
    case 'stringlist':
      if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || !x.trim())) errors.push(`${path}: must be a list of text`);
      else if (f.minItems && v.length < f.minItems) errors.push(`${path}: needs at least ${f.minItems}`);
      break;
    case 'list':
      if (!Array.isArray(v)) { errors.push(`${path}: must be a list`); break; }
      if (f.minItems && v.length < f.minItems) errors.push(`${path}: needs at least ${f.minItems}`);
      if (f.maxItems && v.length > f.maxItems) errors.push(`${path}: at most ${f.maxItems}`);
      v.forEach((item, i) => checkObject(item, f.fields, `${path}[${i}]`, errors));
      break;
    case 'object':
      checkObject(v, f.fields, path, errors);
      break;
    default:
      errors.push(`${path}: schema has unknown type ${f.type}`);
  }
}
