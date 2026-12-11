// The park's own sounds (art pass 1, Rhys's pick of 10 December 2026: "sounds of the park"), all synthesised,
// each placed in the park and panned by where you're facing: a music box somewhere out past the carousel that
// winds down, the PA crackling into a garbled voice, the Ferris wheel creaking in the wind, and the clown in his
// booth on the Midway laughing when you're near enough to hear him.
//
//   const S = createParkSounds(() => kit.sfx.on, PLACES);   PLACES = { musicBox: [x, z], pa: [x, z], wheel: [x, z], clown: [x, z] }
//   S.update(dt, { x, z, heading })   heading: degrees, 0 = north (−z), 90 = east; returns 'laugh' when the clown starts

export function createParkSounds(isOn, places) {
  let ctx = null, master = null, noiseBuf = null, shaper = null;
  const start = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    const n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    shaper = ctx.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 4); } shaper.curve = c;
  };
  addEventListener('pointerdown', start, { passive: true });
  const live = () => ctx && isOn() && ctx.state === 'running';

  // a voice placed in the park: gain by distance, pan by bearing from where you face
  const out = (pan, vol) => {
    const g = ctx.createGain(); g.gain.value = vol;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(master); } else g.connect(master);
    return g;
  };
  let you = { x: 0, z: 0, heading: 0 };
  const place = (xz, ref = 40, maxVol = 1) => {
    const dx = xz[0] - you.x, dz = xz[1] - you.z, d = Math.hypot(dx, dz) || 1;
    const bear = Math.atan2(dx, -dz) - you.heading * Math.PI / 180;
    return { pan: Math.max(-0.9, Math.min(0.9, Math.sin(bear))), vol: maxVol * Math.min(1, ref / d) * (Math.cos(bear) < 0 ? 0.7 : 1) };
  };
  function tone(dest, freq, t0, len, { type = 'sine', vol = 0.2, attack = 0.004, slide = 0, detune = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); o.detune.value = detune; if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t0 + len);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    o.connect(g).connect(dest); o.start(t0); o.stop(t0 + len + 0.05);
  }
  function hiss(dest, t0, len, { freq = 2000, q = 1, vol = 0.2, type = 'bandpass' } = {}) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    s.connect(f).connect(g).connect(dest); s.start(t0, Math.random()); s.stop(t0 + len + 0.05);
  }

  // the music box: an old waltz of our own in a minor key, a little out of tune, slowing as it winds down
  const TUNE = [[76, 1], [72, 1], [69, 1], [76, 1], [72, 1], [69, 1], [77, 2], [76, 1], [74, 3], [74, 1], [71, 1], [68, 1], [74, 1], [71, 1], [68, 1], [76, 2], [74, 1], [72, 3],
    [69, 1], [72, 1], [76, 1], [81, 2], [80, 1], [77, 1], [76, 1], [74, 1], [72, 2], [71, 1], [69, 3]];
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  function musicBox() {
    const { pan, vol } = place(places.musicBox, 60, 0.9); if (vol < 0.05) return;
    const dest = out(pan, vol), t0 = ctx.currentTime + 0.05, sour = (Math.random() - 0.5) * 30;
    let t = t0, beat = 0.36;
    const len = 12 + Math.floor(Math.random() * (TUNE.length - 12));
    for (let i = 0; i < len; i++) {
      const [m, b] = TUNE[i], wind = Math.max(0, i - (len - 6)) / 6;             // the last few notes drag and sag
      const f = midi(m) * (1 - wind * 0.06), d = sour + (Math.random() - 0.5) * 18;
      tone(dest, f, t, 1.4, { type: 'sine', vol: 0.11, detune: d }); tone(dest, f * 2.01, t, 0.5, { type: 'sine', vol: 0.035, detune: d }); tone(dest, f * 3.98, t, 0.18, { type: 'triangle', vol: 0.015 });
      if (i % 3 === 0) tone(dest, midi(m - 24), t, 1.2, { type: 'sine', vol: 0.05 });
      t += b * beat * (1 + wind * 1.4);
    }
  }
  // the PA: a crackle, a feedback whine, a voice you can't make out, then the crackle again
  function pa() {
    const { pan, vol } = place(places.pa, 120, 0.8); if (vol < 0.05) return;
    const dest = out(pan, vol), t0 = ctx.currentTime + 0.05;
    for (let i = 0; i < 9; i++) hiss(dest, t0 + Math.random() * 0.5, 0.05 + Math.random() * 0.08, { freq: 1800 + Math.random() * 1500, q: 0.8, vol: 0.18 });
    if (Math.random() < 0.5) tone(dest, 2200 + Math.random() * 600, t0 + 0.3, 1.1, { type: 'sine', vol: 0.03, attack: 0.3 });
    // the voice: a buzz through two moving formants, chopped into syllables
    const v = ctx.createOscillator(); v.type = 'sawtooth'; v.frequency.value = 118;
    const f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.Q.value = 6; f2.Q.value = 8;
    const g = ctx.createGain(); g.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 1500; lp.Q.value = 0.7; // through a tin horn
    v.connect(f1); v.connect(f2); f1.connect(g); f2.connect(g); g.connect(shaper); shaper.connect(lp).connect(dest);
    let t = t0 + 0.6; const end = t + 1.8 + Math.random() * 1.6;
    while (t < end) {
      const syl = 0.1 + Math.random() * 0.16;
      f1.frequency.setValueAtTime(300 + Math.random() * 600, t); f2.frequency.setValueAtTime(900 + Math.random() * 1600, t);
      v.frequency.setValueAtTime(105 + Math.random() * 40, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.28, t + 0.02); g.gain.linearRampToValueAtTime(0.0001, t + syl);
      t += syl + (Math.random() < 0.2 ? 0.25 : 0.03);
    }
    v.start(t0 + 0.6); v.stop(end + 0.2);
    for (let i = 0; i < 6; i++) hiss(dest, end + Math.random() * 0.4, 0.05 + Math.random() * 0.1, { freq: 2500, q: 0.8, vol: 0.15 });
  }
  // the wheel creaking: a slow rubbing groan of steel
  function creak() {
    const { pan, vol } = place(places.wheel, 90, 0.9); if (vol < 0.05) return;
    const dest = out(pan, vol), t0 = ctx.currentTime + 0.05, len = 1.2 + Math.random() * 1.6;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(55 + Math.random() * 25, t0); o.frequency.linearRampToValueAtTime(70 + Math.random() * 30, t0 + len);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 14; f.frequency.setValueAtTime(420, t0); f.frequency.linearRampToValueAtTime(700 + Math.random() * 300, t0 + len);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
    for (let t = t0; t < t0 + len; t += 0.045) g.gain.setValueAtTime(0.05 + Math.random() * 0.18, t); // the stick-slip of metal on metal
    g.gain.linearRampToValueAtTime(0.0001, t0 + len + 0.05);
    o.connect(f).connect(g).connect(dest); o.start(t0); o.stop(t0 + len + 0.1);
  }
  // the clown: a mechanical cackle through a broken speaker
  function laugh() {
    const { pan, vol } = place(places.clown, 30, 1); if (vol < 0.12) return false;
    const dest = out(pan, vol), t0 = ctx.currentTime + 0.05, n = 6 + Math.floor(Math.random() * 4);
    const v = ctx.createOscillator(); v.type = 'square';
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
    const g = ctx.createGain(); g.gain.value = 0;
    v.connect(f).connect(g).connect(shaper); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; shaper.connect(lp).connect(dest);
    let t = t0;
    for (let i = 0; i < n; i++) {
      const p = 260 - i * 9 + (i % 2) * 25;
      v.frequency.setValueAtTime(p, t); v.frequency.exponentialRampToValueAtTime(p * 0.78, t + 0.16);
      f.frequency.setValueAtTime(700 + (i % 2) * 400, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      t += 0.21 + (i === n - 3 ? 0.12 : 0);
    }
    v.start(t0); v.stop(t + 0.1);
    tone(dest, 60, t0, 0.4, { type: 'square', vol: 0.05 }); // the motor kicking in
    return true;
  }

  const next = { box: 14 + Math.random() * 20, pa: 30 + Math.random() * 30, creak: 6 + Math.random() * 10, laugh: 8 + Math.random() * 10 };
  return {
    update(dt, pose) {
      if (pose) you = pose;
      for (const k in next) next[k] -= dt;
      if (!live()) return null;
      let ev = null;
      if (next.box <= 0) { next.box = 45 + Math.random() * 50; musicBox(); }
      if (next.pa <= 0) { next.pa = 55 + Math.random() * 60; pa(); }
      if (next.creak <= 0) { next.creak = 9 + Math.random() * 16; creak(); }
      if (next.laugh <= 0) { next.laugh = 22 + Math.random() * 25; if (laugh()) ev = 'laugh'; }
      return ev;
    },
    laugh: () => live() && laugh(),
  };
}
