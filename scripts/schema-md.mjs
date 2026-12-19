// Writes content/SCHEMA.md from content/schema.json.   Run: npm run schema
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'content');
const schema = JSON.parse(fs.readFileSync(path.join(dir, 'schema.json'), 'utf8'));

const WIDGET_NOTES = {
  text: 'single-line text input',
  textarea: 'multi-line plain text box',
  markdown: 'multi-line text box with a short Markdown hint (blank line = new paragraph, *italic*, **bold**, [link](url))',
  date: 'date picker, stored as YYYY-MM-DD',
  time: 'time picker, stored as text like 7:30 pm',
  url: 'single-line text input that accepts https:// addresses and pages of this site',
  email: 'email input',
  image: 'image picker: shows the current image, upload replaces it (browser resizes to 2400 px, JPEG about 0.85, saved under assets/img/uploads/)',
  file: 'file picker for MP3 or MP4 (saved under assets/audio/ or assets/video/)',
  select: 'drop-down of the listed options',
  list: 'repeatable rows with add, delete and drag-to-reorder; each row shows the field named in "row label"',
  group: 'a titled box holding the nested fields',
  tags: 'list of short text rows, add / delete / reorder',
};
const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const ex = (v) => (v === undefined ? '' : '`' + esc(typeof v === 'string' ? (v.length > 70 ? v.slice(0, 67) + '...' : v) : JSON.stringify(v)) + '`');

function rows(fields, prefix = '') {
  let out = '';
  for (const f of fields) {
    const key = prefix + f.key;
    const type = f.type + (f.type === 'select' ? ` (${f.options.join(', ')})` : '') + (f.pattern ? ` /${f.pattern}/` : '') + (f.allowRemote ? ', https:// allowed' : '');
    const extra = [f.help, f.itemLabel ? `Row label: \`${f.itemLabel}\`.` : '', f.minItems ? `At least ${f.minItems}.` : ''].filter(Boolean).join(' ');
    out += `| \`${key}${f.type === 'list' || f.type === 'stringlist' ? '[]' : ''}\` | ${esc(type)} | ${f.required ? 'yes' : 'no'} | ${esc(f.label)} | ${f.widget} | ${ex(f.example)} | ${esc(extra)} |\n`;
    if (f.fields) out += rows(f.fields, key + (f.type === 'list' ? '[].' : '.'));
  }
  return out;
}

let md = `# Content schema

Contract between the content files, the build (\`scripts/build.mjs\`) and the admin forms.
Generated from \`content/schema.json\` by \`npm run schema\`. Edit the JSON, then regenerate.
\`scripts/validate-content.mjs\` checks every file against the JSON before each build and before an admin save.

## Rules

- Every file in \`content/\` is one JSON object. Keys are plain English and flat where possible.
- **Required** means the build fails and the admin must refuse the save when it is empty or missing.
  Optional text fields are written as \`""\`, optional lists as \`[]\`.
- Text is stored as real characters (é, ’, &, →), never HTML entities. The build escapes it.
- **Markdown** fields hold paragraphs separated by a blank line. **Inline Markdown** fields are one line.
  Neither allows images. Raw HTML in Markdown is passed through, so only the owner should edit.
- Images are paths relative to the site root, for example \`assets/img/gallery-04.jpg\`. Filenames use
  hyphens, no spaces. Admin uploads go to \`assets/img/uploads/\`.
- Lists keep their order. The one exception is \`concerts.concerts\`, which the site sorts by date.
- Dates are \`YYYY-MM-DD\`. Times are \`h:mm am/pm\`.
- A page's search and sharing text lives in \`site.pages.<page>\`, not in the page's own file.
- Not in the model on purpose: button and form labels that belong to the layout (for example the contact form field labels, "Send message", "Skip to content"). They are in \`src/templates/\`.

## Value types

| Type | Stored as |
| --- | --- |
${Object.entries(schema.types).map(([k, v]) => `| \`${k}\` | ${esc(v)} |`).join('\n')}

## Form widgets

| Widget | Behaviour |
| --- | --- |
${Object.entries(WIDGET_NOTES).map(([k, v]) => `| \`${k}\` | ${esc(v)} |`).join('\n')}

## Files

| File | Holds | Pages that use it |
| --- | --- | --- |
`;
const USED = { site: 'every page (header, footer, search text, home hero)', home: 'index', concerts: 'index (next three), schedule', gallery: 'gallery', biography: 'biography', teaching: 'teaching', press: 'press', contact: 'contact', album: 'album, index, discography', recordings: 'listen, discography', videos: 'listen, video' };
for (const [k, v] of Object.entries(schema.files)) md += `| [\`${k}.json\`](#${k}json) | ${esc(v.title)} | ${USED[k]} |\n`;

for (const [k, v] of Object.entries(schema.files)) {
  md += `\n## ${k}.json\n\n**${v.title}.** ${v.description}\n\n`;
  md += '| Field | Type | Required | Label in the form | Widget | Example | Notes |\n| --- | --- | --- | --- | --- | --- | --- |\n';
  md += rows(v.fields);
}
fs.writeFileSync(path.join(dir, 'SCHEMA.md'), md);
console.log('Wrote content/SCHEMA.md');
