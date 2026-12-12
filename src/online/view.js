// The Online tile's words and numbers, pure (tests/online.test.mjs): friend codes, scores, times, the board rows and
// the feed lines the page draws.
import { courseById, gameById } from './catalog.js';

export const CODE_CHARS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
// what was typed or scanned → a 6-character code, or null (a scanned link's #add=… counts)
export function cleanCode(s) {
  let t = String(s || '');
  const m = t.match(/[#?&]add=([0-9A-Za-z·\- ]+)/); if (m) t = m[1];
  t = t.toUpperCase().replace(/[^0-9A-Z]/g, '');
  return t.length === 6 && [...t].every(c => CODE_CHARS.includes(c)) ? t : null;
}
export const showCode = c => (c && c.length === 6 ? `${c.slice(0, 3)}·${c.slice(3)}` : c || '');
export const codeLink = (base, c) => `${String(base).replace(/[#?].*$/, '').replace(/[^/]*$/, '')}online.html#add=${c}`;

export const toPar = n => (n == null ? '' : n === 0 ? 'E' : n > 0 ? `+${n}` : `−${-n}`);

export function ago(t, now = Date.now()) {
  const ms = now - (typeof t === 'number' ? t : Date.parse(t)), m = ms / 60e3;
  if (!Number.isFinite(m)) return '';
  if (m < 2) return 'Just now';
  if (m < 60) return `${Math.round(m)} min ago`;
  if (m < 24 * 60) return `${Math.round(m / 60)} h ago`;
  const d = new Date(now - ms), y = new Date(now); y.setDate(y.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// board rows with their ranks (ties share one)
export function ranked(rows, key, low = true) {
  let last = null, rank = 0;
  return rows.map((r, i) => { const v = r[key]; if (v !== last) { rank = i + 1; last = v; } return { ...r, rank }; });
}

// one feed line: what was played, from the round
export function feedLine(r) {
  if (r.mode === 'course') {
    const c = courseById(r.course);
    return { what: (c && c.name) || r.course_name || r.course, tee: r.tee_name ? { name: r.tee_name, color: r.tee_color || '#a9bcc2' } : null,
      score: r.to_par == null ? String(r.total ?? '') : toPar(r.to_par), sub: r.total == null ? '' : String(r.total), board: { kind: 'course', id: r.course } };
  }
  const g = gameById(r.game), d = g && g.difficulties.find(x => x.id === r.difficulty);
  return { what: (g && g.title) || r.game, diff: d ? d.label : r.difficulty || '', score: r.score == null ? '' : String(Math.round(Number(r.score))), sub: '',
    board: { kind: 'game', id: r.game, difficulty: r.difficulty } };
}

// the answers request_friend and find_friend_code give, in words
export function friendWords(res, name) {
  const n = name || (res && res.name) || 'them';
  switch (res && res.status) {
    case 'sent': return `Request sent to ${n}. They show as a friend once they accept.`;
    case 'accepted': return `You and ${n} are friends now.`;
    case 'friends': return `You and ${n} are already friends.`;
    case 'waiting': return `Your request to ${n} is still waiting for them.`;
    case 'self': return 'That\'s your own code.';
    case 'limit': return 'You have a lot of requests waiting. Try again once some are answered.';
    case 'none': return 'No one has that code. Check it with them.';
    default: return 'That didn\'t go through. Try again in a minute.';
  }
}
