// The Shooting Gallery's scene sounds (art pass 1, Rhys's pick: scene sounds), all synthesised, quiet under the game's
// own sounds: the camp's creek, crickets, an owl and a few bars of fiddle; the Old West's wind, a saloon piano and a
// train bell. They start after the first tap and follow the game's Sound switch.
//   const A = createGalleryAudio(() => kit.sfx.on, 'backwoods' | 'oldwest');   A.update(dt) each frame
//   A.gag(kind)   the little sound of a target's gag: pop, spin, flip, swing, rock, shake

export function createGalleryAudio(isOn, scene) {
  let ctx = null, master = null, noise = null, bed = null, t0 = 0;
  const start = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const n = ctx.sampleRate * 2; noise = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // the bed: the creek (band-passed noise that gurgles) or the desert wind (low noise that swells)
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    if (scene === 'carnival') { f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.4; g.gain.value = 0.045; lfo.frequency.value = 0.3; lg.gain.value = 0.02; lfo.connect(lg).connect(g.gain); }   // the crowd, far off
    else if (scene === 'oldwest') { f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.16; lfo.frequency.value = 0.09; lg.gain.value = 0.1; lfo.connect(lg).connect(g.gain); }
    else { f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.7; g.gain.value = 0.05; lfo.frequency.value = 5.5; lg.gain.value = 500; lfo.connect(lg).connect(f.frequency); }
    src.connect(f).connect(g).connect(master); src.start(); lfo.start(); bed = g;
  };
  addEventListener('pointerdown', start, { passive: true });
  const live = () => ctx && ctx.state === 'running' && isOn();
  const tone = (freq, at, len, vol, type = 'sine', slide = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(master); o.start(at); o.stop(at + len + 0.05);
  };
  const hiss = (at, len, freq, vol) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(f).connect(g).connect(master); s.start(at, Math.random()); s.stop(at + len + 0.05);
  };
  // the things that happen now and then: [seconds between, jitter, what plays]
  const N = { D4: 293.7, E4: 329.6, G4: 392, A4: 440, B4: 493.9, D5: 587.3, E5: 659.3, G5: 784, C4: 261.6, F4: 349.2, C5: 523.3 };
  const EVENTS = scene === 'carnival' ? [
    [16, 10, at => { [N.C5, N.E5, N.G5, N.E5, N.C5, N.G4, N.A4, N.C5, N.E5, N.C5, N.A4, N.F4, N.G4, N.B4, N.D5, N.B4, N.G4, N.D4].forEach((f, i) => { tone(f, at + i * 0.24, 0.26, 0.026, 'square'); if (i % 3 === 0) tone(f / 2, at + i * 0.24, 0.5, 0.02, 'triangle'); }); }],   // the calliope's waltz
    [9, 7, at => { tone(1568, at, 0.5, 0.02, 'sine'); tone(2093, at + 0.12, 0.5, 0.014, 'sine'); }],                                                // a bell dings somewhere on the wall
    [21, 14, at => { hiss(at, 1.2, 700, 0.03); hiss(at + 1.25, 0.5, 1800, 0.05); for (let i = 0; i < 6; i++) hiss(at + 1.4 + i * 0.09, 0.08, 3000 + i * 300, 0.02); }],   // a firework: whoosh, crack, crackle
    [5, 4, at => { for (let i = 0; i < 5; i++) hiss(at + i * 0.16, 0.03, 2400, 0.012); }],                                                          // the clockwork ticking over
  ] : scene === 'oldwest' ? [
    [34, 20, at => { [N.C4, N.E4, N.G4, N.C5, N.G4, N.E4, N.F4, N.A4, N.C5, N.A4, N.G4, N.E4, N.C4].forEach((f, i) => { tone(f, at + i * 0.17, 0.2, 0.035, 'triangle'); if (i % 2 === 0) tone(f / 2, at + i * 0.17, 0.16, 0.02, 'triangle'); }); }],   // the saloon's piano
    [48, 30, at => { for (let i = 0; i < 5; i++) { tone(1180, at + i * 0.62, 0.5, 0.03, 'sine'); tone(1765, at + i * 0.62, 0.4, 0.014, 'sine'); } }],                                  // a train bell, far off
    [26, 18, at => { tone(2300, at, 0.5, 0.02, 'sine', 0.72); tone(2300, at + 0.7, 0.45, 0.014, 'sine', 0.72); }],                                                                          // a hawk
  ] : [
    [2.2, 1.6, at => { for (let i = 0; i < 3; i++) tone(4300 + Math.random() * 300, at + i * 0.075, 0.05, 0.012, 'sine'); }],                                                                 // crickets
    [30, 18, at => { tone(392, at, 0.3, 0.03, 'sine', 0.9); tone(392, at + 0.42, 0.22, 0.026, 'sine', 0.9); tone(370, at + 0.72, 0.7, 0.03, 'sine', 0.8); }],                                 // an owl
    [44, 26, at => { [N.D4, N.E4, N.G4, N.A4, N.B4, N.A4, N.G4, N.E4, N.D5, N.B4, N.A4, N.G4].forEach((f, i) => tone(f, at + i * 0.2, 0.22, 0.022, 'sawtooth')); }],                           // a few bars of fiddle from the cabin
    [19, 12, at => { tone(140, at, 0.18, 0.03, 'sine', 0.6); hiss(at + 0.02, 0.3, 900, 0.03); }],                                                                                            // a fish in the creek
  ];
  const next = EVENTS.map(([gap, jit]) => 4 + Math.random() * (gap + jit));
  return {
    update(dt) {
      if (!ctx) return;
      const on = live(); master.gain.value += ((on ? 0.9 : 0) - master.gain.value) * Math.min(1, dt * 2);
      if (!on) return;
      t0 += dt;
      EVENTS.forEach(([gap, jit, play], i) => { if (t0 >= next[i]) { next[i] = t0 + gap + Math.random() * jit; try { play(ctx.currentTime + 0.05); } catch (e) { /* a busy audio thread: skip it */ } } });
    },
    gag(kind) {
      if (!live()) return; const at = ctx.currentTime + 0.12;
      if (kind === 'pop') tone(260, at, 0.22, 0.07, 'sine', 2.4);
      else if (kind === 'spin') { tone(300, at, 0.9, 0.035, 'triangle', 2.6); hiss(at, 0.8, 2600, 0.03); }
      else if (kind === 'flip') { hiss(at, 0.06, 1800, 0.12); hiss(at + 0.7, 0.07, 1200, 0.1); }
      else if (kind === 'swing') { tone(520, at, 0.3, 0.03, 'sawtooth', 0.7); tone(430, at + 0.38, 0.3, 0.025, 'sawtooth', 1.3); }
      else if (kind === 'rock') { for (let i = 0; i < 4; i++) hiss(at + i * 0.2, 0.08, 500, 0.08); }
      else for (let i = 0; i < 7; i++) hiss(at + i * 0.07, 0.04, 3200 + (i % 2) * 900, 0.06);
    },
  };
}
