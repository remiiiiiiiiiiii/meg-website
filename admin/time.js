// Dates and times as the site stores them.
import { SITE_ZONE, todayIn } from './rules.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export function humanDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}
// Today's date in Hong Kong (SITE_ZONE), whatever the computer's own clock is set to, so the admin's
// "Coming up" and "Already happened" match the site, which uses the same zone.
export function today(now = new Date()) {
  return todayIn(SITE_ZONE, now);
}

// Is a save live? Yes when the site's version.json names its commit, or when the live build began
// after the save (server times on both sides): the site builds the newest commit on the branch,
// which then includes this one even if someone else's commit arrived on top of it.
export function isLive(version, commit, savedAt) {
  if (!version || typeof version !== 'object') return false;
  if (commit && version.sha === commit) return true;
  const built = Date.parse(version.built);
  const saved = Date.parse(savedAt);
  return Number.isFinite(built) && Number.isFinite(saved) && built > saved;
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

