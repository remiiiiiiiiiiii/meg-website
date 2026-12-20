// The decisions behind Publish and the status line, without any page code, so tests can run them.
// admin/app.js does the drawing; this file says what to send and what the status line should say.

// Concerts are saved soonest first, so their order in memory does not count as a change.
export const byDate = (a, b) => (a.date || '').localeCompare(b.date || '');

export function canonical(name, data) {
  if (name === 'concerts' && Array.isArray(data?.concerts)) return { ...data, concerts: [...data.concerts].sort(byDate) };
  return data;
}

export const snapshot = (name, data) => JSON.stringify(canonical(name, data));

// What gets sent: a deep copy taken now, so typing during the save cannot change it. Concerts go
// soonest first; order[k] is where the k-th sent concert sits in the form.
export function forSaving(name, data) {
  const copy = structuredClone(data);
  let order = null;
  if (name === 'concerts' && Array.isArray(copy.concerts)) {
    order = copy.concerts.map((_, i) => i).sort((a, b) => byDate(copy.concerts[a], copy.concerts[b]));
    copy.concerts = order.map((i) => copy.concerts[i]);
  }
  return { data: copy, order };
}

// A problem the server reports for "concerts[k]" (sent order) belongs to the form's concerts[order[k]].
export function toFormPath(path, order) {
  if (!order) return path;
  return path.replace(/^concerts\[(\d+)\]/, (m, k) => (order[Number(k)] === undefined ? m : `concerts[${order[Number(k)]}]`));
}

// "concerts.concerts[1].date: needs an answer" -> { path: 'concerts[1].date', message: 'needs an answer' }
export function parseProblem(line) {
  const m = /^[a-z0-9-]+\.(.+?): (.*)$/.exec(line);
  return m ? { path: m[1], message: m[2] } : { path: '', message: line };
}

// The status line when a section opens: always fresh, whatever the last section said.
export const freshStatus = () => ({ kind: 'idle', text: '', href: null });

// The status kind after an edit, or null to keep it. While saving it never changes.
export function statusOnEdit(kind, dirty) {
  if (dirty && ['live', 'saved', 'idle', 'unchanged', 'error'].includes(kind)) return 'dirty';
  if (!dirty && ['dirty', 'error'].includes(kind)) return 'idle';
  return null;
}

// After the server said yes. sentSnapshot is what was sent; nowSnapshot is the form now.
export function afterSave({ sentSnapshot, nowSnapshot, unchanged }) {
  const typedMeanwhile = sentSnapshot !== nowSnapshot;
  if (typedMeanwhile) {
    return {
      kind: 'dirty', dirty: true, rerender: false,
      text: unchanged
        ? 'You changed something while it was checking. Press Publish to put the newest changes on the site.'
        : 'Published, but you changed something while it was publishing. Press Publish again to put the newest changes on the site.',
    };
  }
  if (unchanged) return { kind: 'unchanged', dirty: false, rerender: false, text: '' };
  return { kind: 'saved', dirty: false, rerender: true, watch: true, text: 'Published. The site is updating and will show your change in about a minute.' };
}

// After the server said no. Never leaves the status on "Publishing...".
export function afterSaveError(e) {
  if (e.code === 'login') return { kind: 'dirty', text: 'You were signed out, so this was not published.', resume: true };
  if (e.status === 409 && e.code === 'conflict') return { kind: 'error', text: 'Not published: someone else saved this section first.', conflict: true };
  if (e.status === 422 && e.problems?.length) return { kind: 'error', text: 'Some fields need a look before this can be published.', problems: true };
  return { kind: 'error', text: e.message || 'Something went wrong. Try again in a minute.' };
}
