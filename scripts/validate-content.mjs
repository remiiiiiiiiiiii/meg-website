// Validates content against content/schema.json.
// Used by the build and importable by the admin API:
//   import { validate } from './validate-content.mjs'
//   const errors = validate('concerts', data, schema)   // [] when valid
// Each error is a readable string with the field path, e.g. "concerts[1].date: must be a real date like 2026-07-04".
// The rules themselves live in admin/rules.js, so the admin checks a section the same way before sending it.
import { checkFields } from '../admin/rules.js';

export function validate(name, data, schema) {
  const spec = schema.files[name];
  if (!spec) return [`${name}: not a known content file`];
  return checkFields(data, spec.fields, name, []);
}
