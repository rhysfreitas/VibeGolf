// The stamp every play record carries (the play-data brief, claude/brief-play-data.md): who, which code, which
// tuning, which device, and whether the swing was a normal one for that player and club. Pure: the page passes in
// what it knows (navigator, the page's files), so the rules are testable in node.
//
//   player   the active profile's id (src/telemetry/player.js; one default id per device until profiles exist)
//   build    a fingerprint of the code that ran: an 8-hex FNV-1a hash of the page's own files (its entry module,
//            physics.js, the kit or the course page, the game's logic). The same files hash the same on GitHub Pages,
//            in the Windows app and locally, and tools/tuning/report.mjs maps a fingerprint back to the commit by
//            hashing the same files at each commit. `deploy` adds what the host says (the app's game sha, or the
//            page's Last-Modified time on GitHub Pages) when it says anything.
//   tune     a tuning version per game or course: a small integer bumped whenever a tuning number changes, so a
//            review never mixes results from before and after (the kit's `tune`, src/telemetry/tunes.js for courses)
//   device   { kind: 'phone' | 'tablet' | 'pc', shell: 'browser' | 'app' | 'installed', browser }
//   live     already on every shot
//   fair     was this a normal swing for this player and club? true / false; null when it can't be judged (fewer
//            than FAIR_MIN Bag shots with that club, no club, a game exempt from bag tracking, a partial swing asked
//            for); 'seed' is reserved for the profiles' level-seeded numbers

import { canonClub } from '../world/clubs.js';

export const FAIR_MIN = 8;          // Bag shots with a club before its swings are judged
export const FAIR_BAND = [0.1, 0.9]; // the middle 80%
export const PARTIAL = 0.85;        // an ask under 85% of the club's typical carry is a partial swing: not judged

// 32-bit FNV-1a over a string, as 8 hex characters
export function fnv(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
// the build fingerprint of a set of files: each file's text with its path (repo-relative, sorted), so the order the
// page lists them in doesn't matter and a file moving changes it
export function buildOf(files) {
  const list = files.filter(f => f && typeof f.text === 'string').map(f => [String(f.path).replace(/^\.?\//, ''), f.text]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (!list.length) return null;
  return fnv(list.map(([p, t]) => `${p}\n${t.replace(/\r\n/g, '\n')}`).join('\n\u0000\n'));
}
// a repo-relative path from a page URL: everything after the site's root (the folder holding src/, assets/, …)
export function repoPath(url) {
  const s = String(url), i = s.search(/\/(src|vendor|styles|assets)\//);
  return i >= 0 ? s.slice(i + 1).split(/[?#]/)[0] : s.split(/[?#]/)[0].split('/').pop();
}
// what the host says about the deploy: Last-Modified on GitHub Pages (document.lastModified is "now" when a page has
// no such header, so a time within a minute of the page loading means nothing was said)
export function deployOf({ lastModified = null, loadedAt = Date.now(), appSha = null } = {}) {
  if (appSha) return `app:${String(appSha).slice(0, 7)}`;
  const t = lastModified ? Date.parse(lastModified) : NaN;
  if (!isFinite(t) || Math.abs(loadedAt - t) < 60e3) return null;
  return `site:${new Date(t).toISOString().slice(0, 16)}Z`;
}

// phone or PC, browser or app, from the user agent (and whether it's the Windows app or an installed web app)
export function deviceOf({ ua = '', maxTouch = 0, app = false, standalone = false } = {}) {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && maxTouch > 1);
  const kind = ipad || /Tablet|Android(?!.*Mobile)/.test(ua) ? 'tablet' : /Mobi|iPhone|iPod|Android/.test(ua) ? 'phone' : 'pc';
  const browser = /Bluefy/.test(ua) ? 'bluefy' : /Electron/.test(ua) ? 'electron' : /Edg\//.test(ua) ? 'edge' : /CriOS|Chrome\//.test(ua) ? 'chrome'
    : /FxiOS|Firefox\//.test(ua) ? 'firefox' : /Safari\//.test(ua) ? 'safari' : 'other';
  return { kind, shell: app ? 'app' : standalone ? 'installed' : 'browser', browser };
}

// ---------- fair swings ----------
const quant = (a, p) => { const b = a.filter(v => isFinite(v)).sort((x, y) => x - y); if (!b.length) return null; const i = (b.length - 1) * p, lo = Math.floor(i); return b[lo] + (b[Math.min(lo + 1, b.length - 1)] - b[lo]) * (i - lo); };
const median = a => quant(a, 0.5);
// The Bag's shots: Practice Ground, live, flat and still (My game's practiceShots), the last 40 per club
export function bagShots(shots, club, player = null) {
  const own = s => !player || !s.player || s.player === player;
  const c = canonClub(club);
  return shots.filter(s => canonClub(s.club) === c && !s.guest && s.practice && s.live !== false && s.result && isFinite(s.result.carry) && !s.result.cond && s.ball && isFinite(s.ball.Speed) && own(s)).slice(-40);
}
// a club's normal swing for this player: the middle 80% of ball speed and carry, and the typical carry
export function bandOf(shots, club, player = null) {
  const S = bagShots(shots, club, player);
  if (S.length < FAIR_MIN) return null;
  const sp = S.map(s => s.ball.Speed), c = S.map(s => s.result.carry);
  return { n: S.length, speed: [quant(sp, FAIR_BAND[0]), quant(sp, FAIR_BAND[1])], carry: [quant(c, FAIR_BAND[0]), quant(c, FAIR_BAND[1])], typical: median(c) };
}
// is { speed, carry } inside the band? carry is the shot's carry on flat ground at the range's air (the recorder
// works it out from the ball with physics.js), so a game's own ground (a target below you) doesn't count against it
export function judgeFair(band, { speed, carry }) {
  if (!band || !isFinite(speed)) return null;
  const inS = speed >= band.speed[0] && speed <= band.speed[1];
  const inC = !isFinite(carry) || (carry >= band.carry[0] && carry <= band.carry[1]);
  return inS && inC;
}
// an ask that wants a partial swing with this club (a 50 yd pitch with a sand wedge) can't be judged against the
// player's full swings
export const isPartial = (band, askYd) => !!band && isFinite(askYd) && isFinite(band.typical) && askYd < band.typical * PARTIAL;
