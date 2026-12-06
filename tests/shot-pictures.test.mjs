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
  assert.match(P.clubLabel('7 iron'), />7 IRON</);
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
