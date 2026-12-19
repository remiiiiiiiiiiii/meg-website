// Dates and times as the site stores them.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function humanDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "7:30 pm" <-> "19:30" for the browser's time picker.
export function to24(t) {
  const m = /^(\d{1,2}):(\d{2}) (am|pm)$/.exec(t || '');
  if (!m) return '';
  let hr = Number(m[1]) % 12;
  if (m[3] === 'pm') hr += 12;
  return `${String(hr).padStart(2, '0')}:${m[2]}`;
}
export function from24(t) {
  const m = /^(\d{2}):(\d{2})$/.exec(t || '');
  if (!m) return '';
  const hr = Number(m[1]);
  return `${hr % 12 || 12}:${m[2]} ${hr >= 12 ? 'pm' : 'am'}`;
}

