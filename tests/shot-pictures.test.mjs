// The picture bar's figures (src/shot-pictures.js): pure SVG strings, checked without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/shot-pictures.js';
import { IMAGES } from '../src/picture-images.js';
import fs from 'fs';

const SHOT = { Speed: 120, VLA: 16.3, HLA: 0.2, TotalSpin: 7097, SpinAxis: 2.5, Club: { Speed: 90, Path: -2.5, FaceToTarget: 0.6, AngleOfAttack: -4.2 } };
const R = { carry: 172, totalDown: 175, offline: 3, apexFt: 95, descent: 48 };
const D = P.readShot(SHOT, R);
const rotOf = (svg, cls) => +new RegExp(`rotate\\((-?[\\d.]+)\\)"[^>]*class="${cls}"`).exec(svg)?.[1];

test('the images exist and carry their sizes and anchors', () => {
  for (const [k, I] of Object.entries(IMAGES)) {
    assert.ok(fs.existsSync(new URL('../' + I.src, import.meta.url)), k);
    assert.ok(I.w > 10 && I.h > 10 && isFinite(I.ax) && isFinite(I.ay), k);
  }
  // the 7 iron at the drawings' size: about 24 x 51 from the toe, about 61 x 29 from above
  assert.ok(Math.abs(IMAGES.ironSide.h - 51.2) < 3 && IMAGES.ironTop.w > 50 && IMAGES.ironTop.w < 75);
});

test('readShot: club speed measured or modelled (≈), smash, start, the bend, untrusted club data left out', () => {
  assert.equal(D.clubMeasured, true); assert.equal(D.clubSpeed, 90); assert.ok(Math.abs(D.smash - 1.333) < 0.01);
  assert.equal(D.face, 0.6); assert.equal(D.path, -2.5); assert.equal(D.attack, -4.2); assert.equal(D.partial, false);
  const m = P.readShot({ ...SHOT, Club: undefined }, R, { clubDelivery: { smash: 1.33, aoa: -4.3 } });
  assert.equal(m.clubMeasured, false); assert.ok(Math.abs(m.clubSpeed - 120 / 1.33) < 0.01); assert.equal(m.face, null); assert.equal(m.attack, -4.3);
  const u = P.readShot(SHOT, R, { trusted: false });
  assert.equal(u.face, null); assert.equal(u.trusted, false);
  assert.equal(P.readShot(SHOT, null).partial, true);
});

test('the spin arrow leans with the axis at 3x, capped at 60 deg; topspin turns it up', () => {
  assert.equal(P.spinLean(2.5), 7.5); assert.equal(P.spinLean(-4), -12); assert.equal(P.spinLean(30), 60); assert.equal(P.spinLean(-30), -60);
  assert.equal(rotOf(P.spinFigure(D), 'pv-spinarrow'), -7.5);
  assert.equal(rotOf(P.spinFigure({ ...D, spin: -1500 }), 'pv-spinarrow'), 172.5);
});

test('the direction arrow and the miss are coloured for the side; nothing for the miss before the ball is down', () => {
  assert.match(P.spinFigure(D), new RegExp(`stroke="${P.COLORS.right}"[^>]*class="pv-dir"`));
  assert.match(P.spinFigure({ ...D, side: -9 }), new RegExp(`stroke="${P.COLORS.left}"[^>]*class="pv-dir"`));
  assert.match(P.spinFigure({ ...D, side: 0.2 }), /stroke="#ffffff"[^>]*class="pv-dir"/);
  assert.doesNotMatch(P.spinFigure({ ...D, partial: true }), /pv-miss/);
  assert.match(P.spinFigure(D), />7,097</); assert.match(P.spinFigure(D), /FADE/);
  assert.doesNotMatch(P.spinFigure(D), /pv-axis/); assert.match(P.spinFigure(D, { detailed: true }), /axis 2\.5° R/);
});

test('shape names, flipped for a left-hander; face to path in his words', () => {
  assert.equal(P.shapeName(0.2, 2.5), 'Fade'); assert.equal(P.shapeName(0, 0.5), 'Straight'); assert.equal(P.shapeName(0, 12), 'Slice');
  assert.equal(P.shapeName(-3, -4), 'Pull draw'); assert.equal(P.shapeName(3, 0), 'Push'); assert.equal(P.shapeName(-2.5, 11), 'Pull slice');
  assert.equal(P.shapeName(0.2, 2.5, { lefty: true }), 'Draw'); assert.equal(P.shapeName(3, 0, { lefty: true }), 'Pull');
  assert.equal(P.faceToPathText(0.6, -2.5), '3.1° open to path'); assert.equal(P.faceToPathText(-2, 1), '3.0° closed to path');
  assert.equal(P.faceToPathText(0.6, -2.5, { lefty: true }), '3.1° closed to path'); assert.equal(P.faceToPathText(1, 1.1), 'square to path');
});

test('impact: launch, ball speed, club speed with ≈ when modelled; detailed adds attack and smash and moves up and right', () => {
  const s = P.impactFigure(D);
  assert.match(s, /16\.3°/); assert.match(s, />120</); assert.match(s, />90</); assert.match(s, /translate\(-14,14\)/);
  assert.doesNotMatch(s, /ATTACK|SMASH/);
  assert.match(P.impactFigure({ ...D, clubMeasured: false }), />≈90</);
  const det = P.impactFigure(D, { detailed: true });
  assert.match(det, /4\.2° down/); assert.match(det, /1\.33/); assert.doesNotMatch(det, /translate\(-14,14\)/);
  assert.match(det, new RegExp(`stroke="${P.COLORS.path}"`)); // the blue attack arrow
  assert.match(P.impactFigure(D, { kind: 'driver' }), /driver-side\.png/);
});

test('from above: path, start, face named with face to path; untrusted club data dashed and grey with no numbers; mirrored for a left-hander', () => {
  const s = P.fromAboveFigure(D);
  assert.match(s, /2\.5° L/); assert.match(s, /0\.2° R/); assert.match(s, /0\.6° R/); assert.match(s, /3\.1° open to path/);
  assert.match(s, /rotate\(3\)/); // the face at 5x
  const u = P.fromAboveFigure({ ...D, trusted: false, face: null, path: null });
  assert.doesNotMatch(u, /pv-path|pv-face/); assert.match(u, /club not read/); assert.match(u, /stroke-dasharray="3 3"/);
  assert.match(P.fromAboveFigure(D, { lefty: true }), /scale\(-1,1\)/);
});

test('the flight: carry inside the arc, total over the bounces, the peak small; detailed adds the landing angle; faint and the note', () => {
  const s = P.flightFigure(D);
  assert.match(s, /class="pv-carry"[^>]*>172</); assert.match(s, /class="pv-total"[^>]*>175</); assert.match(s, /95 ft/);
  assert.doesNotMatch(s, /lands at/); assert.match(P.flightFigure(D, { detailed: true }), /lands at 48°/);
  assert.match(P.flightFigure(D, { faint: true }), /opacity="\.45"/);
  assert.match(P.flightFigure(D, { note: '9 yd less than flat and calm' }), /9 yd less than flat and calm/);
  assert.doesNotMatch(P.flightFigure({ ...D, total: null }), /pv-total/);
  assert.match(P.flightFigure({ ...D, partial: true }), />—</);
});

test('the top view: dots for this club, the selected one filled with its path, shanks as a red cross; the conditions line', () => {
  const shots = [{ total: 170, carry: 166, side: 2 }, { total: 60, carry: 50, side: 30, shank: true }, { total: 175, carry: 171, side: -4 }];
  const s = P.topViewFigure(shots, { line: 'Flat · calm ›' });
  assert.equal((s.match(/pv-topsel/g) || []).length, 1); assert.match(s, new RegExp(`stroke="${P.COLORS.shank}"`)); assert.match(s, /FLAT · CALM ›/);
  assert.match(P.topViewFigure([], {}), /pv-top/);
});

test('past shots: five rows, newest first as given, the shown one outlined, shanks red; more below', () => {
  const rows = Array.from({ length: 8 }, (_, i) => ({ n: 8 - i, idx: 7 - i, total: 170 + i, side: i - 3, shank: i === 2 }));
  const s = P.pastShotsFigure(rows, { selected: 6, clubLabel: '7I' });
  assert.equal((s.match(/class="pv-row"/g) || []).length, 5); assert.match(s, /pv-more/); assert.match(s, /7I · TOTAL · SIDE/);
  assert.match(s, new RegExp(`fill="${P.COLORS.shankText}"`)); assert.match(s, /stroke="#fff" stroke-width="1.2"/);
});

test('address: the lie (level, slope, effect) and the wind (calm in a dotted ring, else an arrow and its words)', () => {
  assert.match(P.lieFigure({}), />Fairway</); assert.match(P.lieFigure({}), />level</);
  const l = P.lieFigure({ surface: 'rough', up: 6, side: -4, effect: '−6% carry' });
  assert.match(l, /up 6%, ball below feet 4%/); assert.match(l, /−6% carry/); assert.match(l, /rotate\(-18 /);
  const c = P.windFigure({ mph: 0 });
  assert.match(c, /stroke-dasharray="2\.5 3\.5"/); assert.match(c, /CALM/);
  assert.equal(P.windWords(10, 0), 'Into'); assert.equal(P.windWords(10, 180), 'Helping'); assert.equal(P.windWords(10, 90), 'Across, from the right');
  assert.equal(P.windWords(10, 300), 'Into, from the left');
  assert.match(P.windFigure({ mph: 14, from: 300, effect: '+3% carry' }), /INTO/);
});

test('the club label: green when a swing is taken now, amber otherwise', () => {
  assert.match(P.clubLabel('7 iron', 'ready'), new RegExp(`fill="${P.COLORS.ready}"`)); assert.match(P.clubLabel('7 iron', 'wait'), new RegExp(`fill="${P.COLORS.wait}"`));
  assert.match(P.clubLabel('7 iron'), />7i</);
  assert.equal(P.clubShort('Pitching wedge'), 'PW'); assert.equal(P.clubShort('Lob wedge ✓'), 'LW ✓'); assert.equal(P.clubShort('Driver'), 'DR');
  assert.equal(P.clubShort('3 wood'), '3W'); assert.equal(P.clubShort('Hybrid'), 'HY'); assert.equal(P.clubShort('9i'), '9i');
});

test('compose: the frame at 844 x 390, shrunk on a 667 x 375 phone, grown on a desktop; corners kept', () => {
  assert.equal(P.compose({}, 844, 390).viewBox, '0 0 844 390');
  const s = P.compose({ left: ['<g/>'], right: ['<g/>'] }, 667, 375);
  assert.ok(Math.abs(s.W - 844) < 0.5 && s.H > 390);
  assert.match(s.svg, new RegExp(`translate\\(0,${Math.round((s.H - 390) * 100) / 100}\\)`));
  assert.ok(P.compose({}, 1280, 800).k > 1.4);
});

test('test mode: off by default, on for the headless review tools, and a page can force it', async () => {
  const { testMode } = await import('../src/prefs.js');
  const had = globalThis.window;
  globalThis.window = {}; assert.equal(testMode(), false);
  globalThis.window = { __lowq: true }; assert.equal(testMode(), true);
  globalThis.window = { __lowq: true, __testMode: false }; assert.equal(testMode(), false);
  globalThis.window = { __testMode: true }; assert.equal(testMode(), true);
  globalThis.window = had;
});

test('the course: the ask (distance inside the dotted arc, height beside the flag, what it plays), the map yardages', () => {
  const a = P.askFigure({ yards: 196.4, dyFt: -19, name: 'Fairway', plays: 189 });
  assert.match(a, />196</); assert.match(a, /↓19/); assert.match(a, />FAIRWAY</); assert.match(a, /plays 189/);
  assert.doesNotMatch(P.askFigure({ yards: 150, dyFt: 1, plays: 151 }), /plays|↑|↓/); // under 3 ft and 2 yd: left off
  assert.match(P.askFigure({ yards: 27, sub: 'tool only' }), /tool only/);
  const m = P.mapYardsFigure([{ x: 800, y: 60, value: 354, color: '#f5c542' }, { x: 790, y: 62, value: 340, color: '#fff' }, { x: 790, y: 300, value: 12, color: '#fff' }], { x: 720, top: 50, bottom: 190 });
  assert.match(m, /fill="#f5c542"[^>]*>354</); assert.doesNotMatch(m, />12</); // outside the map: left off
  const ys = [...m.matchAll(/<text x="720" y="([\d.]+)"/g)].map(x => +x[1]); assert.ok(ys[1] - ys[0] >= 15); // spaced
  const c = P.compose({ screen: ['<g/>'] }, 667, 375); assert.match(c.svg, new RegExp(`scale\\(${Math.round(1 / c.k * 100) / 100}\\)`));
  assert.doesNotMatch(P.compose({}, 844, 390, { scrim: false }).svg, /pv-scrim/);
});

test('the flight note: a bold head, the rest in lines under it', () => {
  const f = P.flightFigure(D, { note: '20.8 yd long · carry 45 · rolled 3.3 · SW rolls out 3.3 yd on this green' });
  assert.match(f, /font-size="13.5"[^>]*>20.8 yd long</); assert.ok((f.match(/pv-note2/g) || []).length >= 2);
});

test('coaching: a goal on its picture, this shot white inside and red outside, the last few as dots', () => {
  const g = { lo: 1.5, hi: 5.5, value: 3, recent: [0.5, 2, 4] };
  const im = P.impactFigure({ ...D, attack: 3 }, { goals: { launch: { lo: 14, hi: 18, value: 16.3, recent: [12, 15] }, aoa: g } });
  assert.match(im, /pv-goal/); assert.match(im, new RegExp(`stroke="${P.GOAL.inside}" stroke-width="2.6"`)); // launch inside: a white line
  const out = P.impactFigure(D, { goals: { launch: { lo: 20, hi: 24, value: 16.3 } } });
  assert.match(out, new RegExp(`stroke="${P.GOAL.outside}" stroke-width="2.6"`));
  const gg = P.goalGauge(0, 0, 60, { ...g, value: 9 }); assert.match(gg, new RegExp(`fill="${P.GOAL.outside}"`)); assert.equal((gg.match(/fill-opacity=".55"/g) || []).length, 3);
  assert.match(P.spinFigure(D, { goals: { axis: { lo: -14, hi: -2, value: -5 } } }), /pv-goal/);
  assert.match(P.fromAboveFigure(D, { goals: { dir: { lo: -0.5, hi: 5, value: 0.2 }, ftp: { lo: -5, hi: -1.5, value: -3 } } }), /FACE TO PATH/);
  assert.match(P.flightFigure(D, { goals: { carry: { lo: 60, hi: 68, value: 64 } } }), />CARRY</);
  assert.equal(P.goalGauge(0, 0, 60, null), '');
});

test('tempo: backswing against downswing from the R10 timing, left out when missing or not a swing; the figure and its goal', () => {
  const t = P.tempoOf({ takeaway: 1000, transition: 1810, impact: 2080, finish: null });
  assert.ok(Math.abs(t.back - 0.81) < 1e-9 && Math.abs(t.down - 0.27) < 1e-9 && Math.abs(t.ratio - 3) < 1e-9);
  assert.equal(P.tempoOf(null), null);
  assert.equal(P.tempoOf({ takeaway: 1000, transition: null, impact: 2080 }), null);
  assert.equal(P.tempoOf({ takeaway: 1000, transition: 1050, impact: 2080 }), null); // no backswing
  assert.equal(P.readShot({ ...SHOT, Meta: { timing: { takeaway: 0, transition: 810, impact: 1080 } } }, R).tempo.ratio.toFixed(1), '3.0');
  assert.equal(P.readShot(SHOT, R).tempo, null);
  assert.equal(P.tempoFigure(null), '');
  const ok = P.tempoFigure(t, { recent: [2.6, 3.4, null] });
  assert.ok(ok.includes('3.0 : 1') && ok.includes('0.81 s back · 0.27 s down') && ok.includes('pv-goal'));
  assert.ok(ok.includes(`fill="${P.GOAL.inside}"`) && !ok.includes(P.GOAL.outside));
  assert.equal((ok.match(/<circle/g) || []).length, 2);
  // the split sits three quarters along the bar at 3 : 1
  assert.ok(ok.includes(`H${P.TEMPO.x0 + P.TEMPO.w * 0.75} `));
  const quick = P.tempoFigure(P.tempoOf({ takeaway: 0, transition: 600, impact: 900 }));
  assert.ok(quick.includes('2.0 : 1') && quick.includes(P.GOAL.outside));
});
