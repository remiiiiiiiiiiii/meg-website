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

// Is a save live? Yes when the site's version.json names its commit, or when the deployed commit was
// made after the save's commit (version.json `committed`, the API's `committed`: both are commit dates
// from GitHub). The site deploys the newest commit on the branch, and a commit made after hers sits on
// top of hers, so it includes her change. When build of an older commit finishes late, its commit date
// is still older, so it never counts. Without `committed` on either side, only the exact commit counts.
export function isLive(version, commit, committed) {
  if (!version || typeof version !== 'object') return false;
  if (commit && version.sha === commit) return true;
  const deployed = Date.parse(version.committed);
  const saved = Date.parse(committed);
  return Number.isFinite(deployed) && Number.isFinite(saved) && deployed > saved;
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

