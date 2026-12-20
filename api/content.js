// GET /api/content            the list of sections
// GET /api/content?name=x     one section: its fields and its current content
// PUT /api/content?name=x     save one section (and any uploaded images) as one commit
import { route, send, requireMethod, readJson, checkCsrf, ApiError } from './_lib/http.js';
import { requireAuth } from './_lib/auth.js';
import {
  loadSchema, assertCollection, describeCollections, checkContent, serialize, allStrings, missingFiles, UPLOAD_PATH,
} from './_lib/content.js';
import { getStore, configProblem, backendName } from './_lib/store.js';

export default route(async (req, res) => {
  requireMethod(req, 'GET', 'PUT');
  requireAuth(req, process.env, res);
  checkCsrf(req);
  const schema = loadSchema();
  const url = new URL(req.url, 'http://x');
  const name = url.searchParams.get('name');

  if (req.method === 'GET') {
    if (!name) {
      return send(res, 200, { collections: describeCollections(schema), backend: backendName(), problem: configProblem() });
    }
    const spec = assertCollection(name, schema);
    const { text, head } = await getStore().read(name);
    let data;
    try { data = JSON.parse(text); } catch { throw new ApiError(500, 'bad_file', 'This section could not be opened. Tell Rémi.'); }
    return send(res, 200, { name, title: spec.title, description: spec.description || '', fields: spec.fields, data, head });
  }

  // PUT
  const spec = assertCollection(name, schema);
  const store = getStore();
  const body = await readJson(req, 1024 * 1024);
  const errors = checkContent(name, body.data, schema);
  if (errors.length) {
    throw new ApiError(422, 'invalid', 'Some fields need a look before this can be published.', { problems: errors.slice(0, 20) });
  }

  // Images uploaded earlier travel with this save. Only those the content still uses are committed.
  const used = new Set(allStrings(body.data));
  const sent = Array.isArray(body.uploads) ? body.uploads : [];
  const uploads = [];
  for (const u of sent.slice(0, 200)) {
    if (!u || typeof u.path !== 'string' || !UPLOAD_PATH.test(u.path)) throw new ApiError(422, 'invalid', "One of the images couldn't be saved. Add it again.");
    if (backendName() === 'github' && !/^[0-9a-f]{40}$/.test(String(u.blob))) throw new ApiError(422, 'invalid', "One of the images couldn't be saved. Add it again.");
    if (used.has(u.path)) uploads.push({ path: u.path, blob: u.blob });
  }
  if (typeof body.head !== 'string' || body.head.length > 80) throw new ApiError(400, 'body', 'The request could not be read.');
  // Only the uploads checked above (the first 200, used by the content) count as files this save brings.
  const missing = await missingFiles(name, body.data, store, new Set(uploads.map((u) => u.path)), schema);
  if (missing.length) {
    throw new ApiError(422, 'invalid', 'Some fields need a look before this can be published.', { problems: missing.slice(0, 20) });
  }

  const text = serialize(name, body.data, schema);
  const message = `Update ${spec.title.toLowerCase()} from the admin` + (uploads.length ? ` (${uploads.length} ${uploads.length === 1 ? 'image' : 'images'})` : '');
  const result = await store.commit({ name, text, uploads, message, baseHead: body.head });
  // `committed` is the new commit's date: the admin compares it with version.json's `committed`.
  send(res, 200, result);
});
