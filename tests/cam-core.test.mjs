// The camera link's pure core (src/cam/core.js): SDP packing for the QR pairing, frame-interval stats,
// the clock offset, the ball finder and the drop-test fit. core.js is a plain script (it has to run on
// Safari 12), so it is loaded here the way camera.html loads it: as a script with a `self`.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const ROOT = new URL('../', import.meta.url);
const SRC = fs.readFileSync(new URL('src/cam/core.js', ROOT), 'utf8');
const ctx = {}; ctx.self = ctx; vm.runInNewContext(SRC, ctx);
const C = ctx.CamCore;
const J = v => JSON.parse(JSON.stringify(v)); // objects from the script's own realm
const FIX = JSON.parse(fs.readFileSync(new URL('tests/fixtures/cam-sdp.json', ROOT), 'utf8'));

// iOS 12 Safari: nothing newer than ES2017 in the files the camera phone runs
// (ES2018+: optional catch binding, object spread, named groups and lookbehind, flat, fromEntries, finally.)
const SAFARI12 = [/\?\.[\w(\[]/, /\?\?/, /\bstatic\s+\w+\s*=/, /^\s+#\w+/m, /\bimport\s*\(/, /\.at\(/, /\bclass\s/, /catch\s*\{/, /\{\s*\.\.\./, /,\s*\.\.\.\w+\s*\}/,
  /\(\?<[=!\w]/, /\.flat(Map)?\(/, /fromEntries/, /\.finally\(/, /matchAll|replaceAll/, /\bexport\b|^\s*import\s/m];
for (const f of ['src/cam/core.js', 'src/cam/grab.js', 'src/cam/camera-page.js']) {
  test(`${f} uses nothing newer than iOS 12 Safari runs`, () => {
    const raw = fs.readFileSync(new URL(f, ROOT), 'utf8'), src = raw.replace(/^\s*\/\/.*$/gm, '');
    for (const re of SAFARI12) assert.ok(!re.test(src), `${f} matches ${re}`);
    assert.doesNotThrow(() => new vm.Script(raw), 'parses as a classic script');
  });
}

test('base64url round-trips every byte value', () => {
  const b = new Uint8Array(259); for (let i = 0; i < b.length; i++) b[i] = i & 255;
  for (const n of [0, 1, 2, 3, 4, 100, 259]) {
    const s = C.b64u.encode(b.subarray(0, n));
    assert.match(s, /^[A-Za-z0-9_-]*$/);
    assert.deepEqual([...C.b64u.decode(s)], [...b.subarray(0, n)]);
  }
  assert.equal(C.b64u.encode(Buffer.from('hello')), Buffer.from('hello').toString('base64url'));
});

test('an offer packs small enough for a link a phone camera reads, and rebuilds the parts that matter', () => {
  const code = C.pack(FIX.chromeOffer, 'offer');
  assert.ok(code.length < 200, `offer code is ${code.length} chars`);
  const r = C.unpack(code);
  assert.equal(r.type, 'offer');
  const a = C.parseSdp(FIX.chromeOffer), b = C.parseSdp(r.sdp);
  for (const k of ['ufrag', 'pwd', 'fp', 'setup']) assert.equal(b[k], a[k], k);
  assert.deepEqual(J(b.cands.map(c => c.addr + ':' + c.port)), J(a.cands.map(c => c.addr + ':' + c.port)));
  assert.deepEqual(J(b.sections.map(s => [s.kind, s.mid, s.dir])), [['video', '0', 'recvonly'], ['application', '1', 'sendrecv']]);
  assert.deepEqual(J(b.sections[0].pts), J(a.sections[0].pts), 'payload types and codecs kept');
  assert.equal(b.sections[1].sctp, 5000);
  assert.match(r.sdp, /a=group:BUNDLE 0 1/);
});

test('an answer keeps its SSRC, its codec order and an mDNS host name', () => {
  const code = C.pack(FIX.mdnsAnswer, 'answer');
  assert.ok(code.length < 220, `answer code is ${code.length} chars`);
  const r = C.unpack(code);
  assert.equal(r.type, 'answer');
  const a = C.parseSdp(FIX.mdnsAnswer), b = C.parseSdp(r.sdp);
  assert.equal(b.sections[0].ssrc, a.sections[0].ssrc);
  assert.equal(b.sections[0].dir, 'sendonly');
  assert.equal(b.setup, 'active');
  assert.deepEqual(J(b.sections[0].pts), J(a.sections[0].pts), 'the fmtp written in another order still reads as H.264 42e01f');
  assert.match(b.cands[0].addr, /^6f1d9e2a-3b4c-4d5e-8f90-a1b2c3d4e5f6\.local$/);
  assert.match(r.sdp, /a=ssrc:\d+ cname:cam/);
});

test('packing refuses an SDP with no codec it knows, and a damaged code', () => {
  const vp9 = FIX.chromeOffer.replace(/VP8/g, 'VP9').replace(/H264/g, 'AV1');
  assert.throws(() => C.pack(vp9, 'offer'), /codec/);
  const code = C.pack(FIX.chromeOffer, 'offer');
  assert.throws(() => C.unpack(code.slice(0, 30)), /cut short/);
  assert.throws(() => C.unpack('Z' + code.slice(1)), /version/);
});

test('IPv6 and server-reflexive candidates survive the trip', () => {
  const sdp = FIX.chromeOffer.replace(/(a=candidate:[^\n]*typ host[^\n]*\n)/, '$1a=candidate:7 1 udp 1686052607 203.0.113.9 51000 typ srflx raddr 192.0.2.2 rport 9 generation 0\r\na=candidate:8 1 udp 2122197247 2001:db8::1:2 40000 typ host generation 0\r\n');
  const b = C.parseSdp(C.unpack(C.pack(sdp, 'offer')).sdp), h = C.parseSdp(FIX.chromeOffer).cands[0];
  assert.deepEqual(J(b.cands.map(c => `${c.type} ${c.addr}:${c.port}`)), [`host ${h.addr}:${h.port}`, 'srflx 203.0.113.9:51000', 'host 2001:db8:0:0:0:0:1:2:40000']);
});

test('frame intervals: a steady 30 fps, then one with jitter and a dropped frame', () => {
  const steady = Array.from({ length: 31 }, (_, i) => i * 1000 / 30);
  const s = C.intervals(steady);
  assert.ok(Math.abs(s.fps - 30) < 0.01 && s.sd < 1e-9 && s.gaps === 0);
  const rough = steady.filter((_, i) => i !== 10).map((t, i) => t + (i % 2 ? 3 : -3));
  const r = C.intervals(rough);
  assert.equal(r.gaps, 1);
  assert.ok(r.sd > 3 && r.max > 60, JSON.stringify(r));
  const w = C.frameWindow(500); for (const t of steady) w.push(t);
  assert.ok(w.times().length <= 17 && Math.abs(w.stats().fps - 30) < 0.5);
});

test('clock offset comes from the shortest round trip', () => {
  const r = C.clock([{ t0: 0, t1: 5060, t2: 40 }, { t0: 100, t1: 5108, t2: 110 }, { t0: 200, t1: 5230, t2: 260 }]);
  assert.equal(r.rtt, 10);
  assert.equal(r.offset, 5003);
});

function frame(w, h, balls, bgLum = 40) {
  const lum = new Uint8Array(w * h).fill(bgLum), sat = new Uint8Array(w * h).fill(20);
  for (const b of balls) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if ((x + 0.5 - b.x) ** 2 + (y + 0.5 - b.y) ** 2 <= b.r * b.r) { lum[y * w + x] = b.lum ?? 230; sat[y * w + x] = b.sat ?? 10; }
  }
  return { lum, sat };
}

test('the ball finder takes the biggest white patch and ignores colour and the background', () => {
  const f = frame(80, 60, [{ x: 30.3, y: 20.7, r: 4 }, { x: 60, y: 50, r: 2 }, { x: 10, y: 50, r: 6, sat: 160 }]);
  const b = C.blob(f.lum, f.sat, null, 80, 60);
  assert.ok(Math.abs(b.x - 30.3) < 0.3 && Math.abs(b.y - 20.7) < 0.3, JSON.stringify(b));
  assert.ok(b.w >= 7 && b.w <= 9);
  const bg = f.lum.slice();
  assert.equal(C.blob(f.lum, f.sat, bg, 80, 60), null, 'nothing differs from the background');
  const rgba = new Uint8Array([255, 255, 255, 255, 255, 0, 0, 255]);
  const ls = C.lumSat(rgba, 2);
  assert.deepEqual([...ls.lum], [255, 76]); assert.deepEqual([...ls.sat], [0, 255]);
});

// A ball held, then dropped 1.0 m in front of a camera at 30 fps, 400 px per metre.
function dropTrack({ fps = 30, jitterMs = 0, scale = 400, hM = 1.0, seed = 1 } = {}) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  const pts = [], release = 300, g = 9.81, y0 = 50, tFloor = Math.sqrt(2 * hM / g) * 1000;
  for (let i = 0; i < 40; i++) {
    const tc = i * 1000 / fps, tr = tc + jitterMs * 2 * rnd();       // tr: when the page read the frame
    const dt = Math.max(0, tc - release) / 1000;
    let y;
    if (tc < release) y = y0;
    else if (tc - release < tFloor) y = y0 + 0.5 * g * dt * dt * scale;
    else { const u = (tc - release - tFloor) / 1000; y = y0 + hM * scale - Math.max(0, 3.0 * u - 0.5 * g * u * u) * scale; }
    pts.push({ t: tr, y });
  }
  return pts;
}

test('the drop test reads g from clean frame times', () => {
  const r = C.fitDrop(dropTrack(), 400);
  assert.ok(r.ok, r.why);
  assert.ok(Math.abs(r.err) < 0.02, `g ${r.g}`);
  assert.ok(r.frames >= 8, `${r.frames} frames in the air`);
  assert.ok(Math.abs(r.speed - Math.sqrt(2 * 9.81)) < 0.6, `speed ${r.speed}`);
});

test('the drop test shows sloppy frame times as a g error and a timing residual', () => {
  const clean = C.fitDrop(dropTrack(), 400), rough = C.fitDrop(dropTrack({ jitterMs: 8, seed: 7 }), 400);
  assert.ok(rough.ok);
  assert.ok(rough.rmsMs > 2 && rough.rmsMs > 10 * (clean.rmsMs || 0.01), `rms ${rough.rmsMs} ms vs ${clean.rmsMs}`);
  assert.equal(C.fitDrop(dropTrack().slice(0, 9), 400).ok, false, 'only the hold and the release');
});

test('frames seen late at each screen refresh go back on the camera\'s steady clock', () => {
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const T = 1000 / 30, real = [], seen = [];
  for (let i = 0; i < 60; i++) {
    if (i === 20) continue;                                        // a frame the page never saw
    const t = 500 + i * T; real.push(t);
    seen.push(Math.ceil((t + 2) / 16.1) * 16.1 + rnd() * 2);       // the next screen refresh after it arrived (not locked to the camera)
  }
  const st = C.steady(seen);
  assert.equal(st.lost, 1);
  assert.ok(Math.abs(st.period - T) < 0.05, `period ${st.period}`);
  const lag = st.times.map((t, i) => t - real[i]), mean = lag.reduce((a, b) => a + b) / lag.length;
  const wobble = Math.sqrt(lag.reduce((a, b) => a + (b - mean) ** 2, 0) / lag.length);
  assert.ok(wobble < 0.5, `steady times wobble ${wobble} ms about a constant lag`);
  assert.ok(st.rmsMs > 3 && st.ok, 'the seen times were rough, and still read as a steady camera');
  const lumpy = seen.map((t, i) => t + (i % 7 === 3 ? 40 : 0) + (i % 5) * 9);
  assert.equal(C.steady(lumpy).ok, false, 'frames that come in lumps are not a steady clock');
});

test('the drop test on the steady clock recovers g that rough frame times blur', () => {
  const pts = dropTrack(), T = 1000 / 30;
  const rough = pts.map(p => ({ t: Math.ceil((p.t + 3) / 16.1) * 16.1, y: p.y }));
  const st = C.steady(rough.map(p => p.t));
  const fixed = rough.map((p, i) => ({ t: st.times[i], y: p.y }));
  const a = C.fitDrop(rough, 400), b = C.fitDrop(fixed, 400);
  assert.ok(Math.abs(b.err) < 0.01, `steady g err ${b.err}`);
  assert.ok(b.rmsMs < a.rmsMs, `${b.rmsMs} < ${a.rmsMs}`);
  assert.ok(Math.abs(st.period - T) < 0.1);
});

// ---- a dim room: the ball is the small patch that moves, not the biggest bright thing ----
// A dark frame (lum 28) with a big lit face, a small bright lamp and a wall of projector light, all still,
// and a dim ball (lum 105) held, then dropped. Coordinates in a 180×320 sample (a phone held upright).
function dimFrame(ball, { blur = 0 } = {}) {
  const w = 180, h = 320, lum = new Uint8Array(w * h).fill(28), sat = new Uint8Array(w * h).fill(40);
  const put = (x, y, L, S) => { if (x >= 0 && x < w && y >= 0 && y < h) { lum[y * w + x] = L; sat[y * w + x] = S; } };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (((x - 120) / 26) ** 2 + ((y - 70) / 34) ** 2 <= 1) put(x, y, 135, 95);      // a face
    if ((x - 30) ** 2 + (y - 40) ** 2 <= 9) put(x, y, 250, 10);                      // a lamp
    if (x < 14) put(x, y, 170, 120);                                                 // the screen's edge
  }
  if (ball) for (let y = Math.floor(ball.y - 4 - blur); y <= ball.y + 4 + blur; y++) for (let x = Math.floor(ball.x - 4); x <= ball.x + 4; x++) {
    // a ball of radius 3.5 smeared `blur` px down its path
    const dy = Math.max(0, Math.abs(y + 0.5 - ball.y) - blur / 2), dx = x + 0.5 - ball.x;
    if (dx * dx + dy * dy <= 3.5 * 3.5) put(x, y, Math.round(105 - 25 * Math.min(1, blur / 8)), 60);
  }
  return { lum, sat, w, h };
}

test('in a dim room the candidates are small bright patches, not the face or the screen', () => {
  const f = dimFrame({ x: 70.4, y: 150.2 });
  assert.equal(C.blob(f.lum, f.sat, null, f.w, f.h)?.n < 40 && Math.abs(C.blob(f.lum, f.sat, null, f.w, f.h).x - 70.4) < 2, false, 'the old finder does not find the dim ball');
  const c = C.candidates(f.lum, f.sat, f.w, f.h);
  const ball = c.find(p => Math.abs(p.x - 70.4) < 1 && Math.abs(p.y - 150.2) < 1);
  assert.ok(ball, 'the dim ball is a candidate: ' + JSON.stringify(c));
  assert.ok(ball.w >= 6 && ball.w <= 8 && ball.h >= 6 && ball.h <= 8, JSON.stringify(ball));
  assert.ok(!c.some(p => Math.abs(p.x - 120) < 20 && Math.abs(p.y - 70) < 28), 'the face is not: ' + JSON.stringify(c));
  assert.ok(!c.some(p => p.x < 16 && p.h > 20), 'nor the screen edge');
  assert.ok(c.some(p => Math.abs(p.x - 30) < 1.5 && Math.abs(p.y - 40) < 1.5), 'the lamp is (the tracker sorts that out)');
});

test('the tracker follows the ball that falls, past a brighter lamp that stays, and the drop fits g', () => {
  const fps = 60, scale = 150 /* px per metre in the sample */, release = 500, g = 9.81, y0 = 120, hM = 1.0;
  const tr = C.tracker(), tFloor = Math.sqrt(2 * hM / g) * 1000;
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  for (let i = 0; i < 150; i++) {
    const t = i * 1000 / fps, dt = Math.max(0, t - release) / 1000;
    let y = y0 + 0.6 * rnd(), v = 0;                                   // held: the hand wobbles
    if (t >= release && t - release < tFloor) { y = y0 + 0.5 * g * dt * dt * scale; v = g * dt * scale / fps; }
    else if (t - release >= tFloor) y = y0 + hM * scale;
    const f = dimFrame({ x: 70 + 0.4 * rnd(), y }, { blur: Math.min(8, v) });
    tr.push(t, C.candidates(f.lum, f.sat, f.w, f.h));
  }
  const ch = tr.best('down');
  assert.ok(ch && ch.travel > 100, 'a chain that fell: ' + (ch && ch.travel));
  assert.ok(ch.pts.every(p => Math.abs(p.x - 70) < 3), 'it is the ball, not the lamp at x 30');
  assert.ok(ch.pts[0].t < 100, 'and it starts while the ball is still held');
  const fit = C.fitDrop(ch.pts.map(p => ({ t: p.t, y: p.y })), scale);
  assert.ok(fit.ok, JSON.stringify(fit));
  assert.ok(Math.abs(fit.err) < 0.06, 'g within 6%: ' + fit.g);
  // nothing dropped: the steadiest strong patch, and no fall found in it
  const tr2 = C.tracker();
  for (let i = 0; i < 60; i++) { const f = dimFrame({ x: 70 + 0.4 * rnd(), y: 150 + 3 * rnd() }); tr2.push(i * 16.7, C.candidates(f.lum, f.sat, f.w, f.h)); }
  const still = tr2.best('down');
  assert.ok(still && still.travel < 12);
  assert.equal(C.fitDrop(still.pts.map(p => ({ t: p.t, y: p.y })), scale).ok, false, 'a wobbling patch is not a drop');
  assert.equal(C.fitDrop(Array.from({ length: 180 }, (_, i) => ({ t: i * 16.7, y: 317 + 6 * rnd() })), 300).ok, false, 'nor is the wobble in Rhys\'s report');
});

// Rhys's own tracks from his webcam in the dark (3 December 2026): [t ms, y px].
const REAL1 = [[646971,187.8],[647001,187.7],[647048,184.1],[647079,188.9],[647112,190.3],[647176,189.7],[647208,189],[647239,187.7],[647368,190.2],[647399,188.3],[647543,179.4],[647607,179.6],[647672,160.7],[647765,161.5],[647861,184.3],[647893,188.1],[647925,194.4],[647973,204.8],[648005,219.4],[648042,237.1],[648071,259.9],[648105,285],[648138,313.8],[648164,351.9],[648193,393.7],[648226,434.3],[648258,472.6],[648291,504],[648322,528.1],[648354,542.1],[648404,581.1],[648468,665.5],[648567,680.5],[648627,616],[648659,601.4]];
const REAL4 = [[672951,364],[672983,368.1],[673013,370.7],[673042,374.3],[673076,382.8],[673110,394.3],[673147,405.7],[673171,419.8],[673217,439.1],[673250,457.8],[673314,419.7],[673412,596.6],[673445,669.2],[673511,614.8],[673570,619.2]];
test('the drop fit leaves out the hand lowering the ball, and one slipped frame does not cut the fall', () => {
  const a = C.fitDrop(REAL1.map(([t, y]) => ({ t, y })), 1300);
  assert.ok(a.frames >= 8 && a.frames <= 15, JSON.stringify(a));
  assert.ok(a.flightMs < 560, 'not the 700 ms that began with the hand: ' + a.flightMs);
  assert.ok(!a.ok && /freely/.test(a.why), 'and what is left did not fall at anything like g, so it says so: ' + JSON.stringify(a));
  const b = C.fitDrop(REAL4.map(([t, y]) => ({ t, y })), 1300);
  assert.ok(b.frames >= 4, 'the slip at 419.7 is stepped over (it used to stop at 2 frames): ' + JSON.stringify(b));
  const clean = C.fitDrop(dropTrack({ fps: 60 }), 400);
  assert.ok(clean.ok && !clean.rough && Math.abs(clean.err) < 0.02, JSON.stringify(clean));
});

test('a grainy, slow-shutter fall: the motion finder follows the smear the still finder loses', () => {
  // 320×180, a dark scene with grain (±7), a static lamp, and a ball 4 px wide falling at 30 fps with a
  // 1/32 s shutter: in flight it is a streak only ~14 brighter than the dark behind it.
  const w = 320, h = 180, fps = 30, scale = 95, release = 400, g = 9.81, y0 = 30, x0 = 150;
  let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  const tr = C.tracker({ gate: 23 }); let bg = null, seenStill = 0, seenMot = 0, flight = 0;
  for (let i = 0; i < 40; i++) {
    const t = i * 1000 / fps, dt = Math.max(0, t - release) / 1000;
    const lum = new Uint8Array(w * h), sat = new Uint8Array(w * h).fill(50);
    for (let k = 0; k < w * h; k++) lum[k] = 26 + Math.round(14 * rnd());
    for (let y = 18; y < 24; y++) for (let x = 60; x < 66; x++) lum[y * w + x] = 240;             // a lamp
    const y = y0 + 0.5 * g * dt * dt * scale, v = g * dt * scale, smear = v / 32;                // px smeared in the exposure
    const inFlight = t >= release && y < h - 6;
    if (y < h - 6) for (let yy = Math.floor(y - 2 - smear / 2); yy <= y + 2 + smear / 2; yy++) for (let xx = x0 - 2; xx < x0 + 2; xx++) {
      if (yy >= 0 && yy < h) lum[yy * w + xx] = Math.min(255, lum[yy * w + xx] + Math.round(70 * 4 / (4 + smear)));
    }
    if (!bg) bg = C.bgInit(lum);
    const mot = C.motion(lum, bg, w, h), still = C.candidates(lum, sat, w, h);
    C.bgBlend(bg, lum, 0.08);
    if (inFlight && dt > 0.1) { flight++; if (still.some(c => Math.abs(c.x - x0) < 3 && Math.abs(c.y - y) < 6)) seenStill++; if (mot.some(c => Math.abs(c.x - x0) < 3 && Math.abs(c.y - y) < 6)) seenMot++; }
    tr.push(t, mot.concat(still.filter(c => !mot.some(m => Math.abs(m.x - c.x) < 3 && Math.abs(m.y - c.y) < 3))));
  }
  assert.ok(seenMot >= flight - 1, `motion sees the smear in nearly every frame: ${seenMot} of ${flight}`);
  assert.ok(seenStill < seenMot, `the still finder sees it less: ${seenStill}`);
  const ch = tr.best('down');
  assert.ok(ch && ch.travel > 90 && ch.pts.every(p => Math.abs(p.x - x0) < 4), JSON.stringify(ch && ch.pts.slice(0, 3)));
  const fit = C.fitDrop(ch.pts.map(p => ({ t: p.t, y: p.y })), scale);
  assert.ok(fit.ok && Math.abs(fit.err) < 0.1, JSON.stringify(fit));
  // grain alone gives nothing that moves
  const lumA = new Uint8Array(w * h), lumB = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) { lumA[k] = 26 + Math.round(14 * rnd()); lumB[k] = 26 + Math.round(14 * rnd()); }
  assert.equal(C.motion(lumB, C.bgInit(lumA), w, h).length, 0);
  // and a track that drifts down at a steady speed is not a drop
  assert.equal(C.fitDrop(Array.from({ length: 20 }, (_, i) => ({ t: i * 60, y: 200 + (i > 5 ? 28 * (i - 5) : 0) })), 300).ok, false);
});

test('a ball\'s width from a full-resolution crop ignores its glow', () => {
  // a disc of radius 5 (10 px wide), blurred, with a wide dim glow, on a grainy dark background
  const w = 41, h = 41, lum = new Uint8Array(w * h); let s = 9; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = Math.hypot(x + 0.5 - 21.3, y + 0.5 - 19.8);
    const disc = 1 / (1 + Math.exp((r - 5) / 0.9)), glow = 0.22 * Math.exp(-r / 7);
    lum[y * w + x] = Math.round(24 + 190 * disc + 190 * glow * (1 - disc) + 6 * rnd());
  }
  const m = C.discSize(lum, w, h);
  assert.ok(m && m.round && Math.abs(m.d - 10) < 1, JSON.stringify(m));
  // the still finder's own patch, on a quarter-size sample of the same ball, reads far wider
  assert.equal(C.discSize(new Uint8Array(w * h).fill(30), w, h), null, 'nothing there');
});
