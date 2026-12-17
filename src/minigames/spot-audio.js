// Spot Claim's scene sounds (art pass 1, 17 December 2026, Rhys's pick: sounds for each scene), all synthesised and
// quiet under the game's own sounds. They start after the first tap and follow the game's Sound switch.
//   the Game Table: rain on the windows, the fire crackling, the long-case clock ticking, far thunder, the cat
//   the Tournament Grounds: the crowd's murmur, a herald's fanfare, hooves down the tilt, the church bell, a hawk
//   the Lost Chessboard: the falls, insects, macaws, a bird that whistles, a howler far off, stone that settles
//   const A = createSpotAudio(() => kit.sfx.on, 'table' | 'tourney' | 'chess');   A.update(dt) each frame
//   A.claim(stolen)   the scene's answer to a spot changing hands;   A.win()   and to the game being won

export function createSpotAudio(isOn, scene) {
  let ctx = null, master = null, noise = null, t0 = 0;
  const bed = (type, freq, q, vol, lfoHz = 0, lfoAmt = 0, onFreq = false) => {
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true; const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    if (lfoHz) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = lfoHz; lg.gain.value = lfoAmt; l.connect(lg).connect(onFreq ? f.frequency : g.gain); l.start(); }
    src.connect(f).connect(g).connect(master); src.start(0, Math.random()); return g;
  };
  let crowd = null;
  const start = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const n = ctx.sampleRate * 2; noise = ctx.createBuffer(1, n, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    if (scene === 'table') { bed('highpass', 2600, 0.3, 0.028, 0.13, 0.008); bed('bandpass', 700, 0.5, 0.03, 0.07, 0.012); bed('lowpass', 160, 0.5, 0.05, 0.6, 0.02); }           // rain on glass, rain outside, the fire's low roar
    else if (scene === 'tourney') { crowd = bed('bandpass', 560, 0.45, 0.05, 0.27, 0.018); bed('lowpass', 300, 0.4, 0.035, 0.08, 0.02); }                                         // the crowd, the wind in the banners
    else { bed('lowpass', 520, 0.4, 0.06, 0.11, 0.012); bed('bandpass', 5200, 6, 0.012, 7.5, 0.008); bed('bandpass', 3400, 9, 0.006, 11, 0.005); }                                // the falls, insects
  };
  addEventListener('pointerdown', start, { passive: true });
  const live = () => ctx && ctx.state === 'running' && isOn();
  const tone = (freq, at, len, vol, type = 'sine', slide = 0, attack = 0.02) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(g).connect(master); o.start(at); o.stop(at + len + 0.05);
  };
  const hiss = (at, len, freq, vol, q = 2) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(f).connect(g).connect(master); s.start(at, Math.random()); s.stop(at + len + 0.05);
  };
  const swell = (at, len, freq, vol) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, at + len); s.connect(f).connect(g).connect(master); s.start(at, Math.random()); s.stop(at + len + 0.05); };
  const brass = (f, at, len, vol) => { tone(f, at, len, vol, 'sawtooth', 0, 0.04); tone(f * 2, at, len, vol * 0.3, 'square', 0, 0.04); };
  const C5 = 523.3, E5 = 659.3, G5 = 784, C6 = 1046.5, G4 = 392;
  // the things that happen now and then: [seconds between, jitter, what plays]
  const EVENTS = scene === 'table' ? [
    [1, 0, at => { hiss(at, 0.03, 2200, 0.02, 6); hiss(at + 0.5, 0.03, 1700, 0.016, 6); }],                                                                // tick, tock
    [2.2, 3, at => { for (let i = 0; i < 1 + Math.random() * 3; i++) hiss(at + i * (0.05 + Math.random() * 0.2), 0.03, 1200 + Math.random() * 2600, 0.05, 3); }],   // the fire spits
    [34, 30, at => { swell(at, 4.5, 90, 0.16); swell(at + 0.6, 3.5, 60, 0.12); }],                                                                         // thunder, a long way off
    [47, 40, at => { for (let i = 0; i < 26; i++) tone(27 + (i % 2), at + i * 0.036, 0.034, 0.02, 'sawtooth'); }],                                         // the cat purrs
    [26, 20, at => { hiss(at, 0.5, 5200, 0.03, 0.8); }],                                                                                                   // a gust throws rain at the glass
  ] : scene === 'tourney' ? [
    [38, 24, at => { [G4, C5, E5, G5, E5, G5].forEach((f, i) => brass(f, at + i * 0.2, i === 5 ? 0.7 : 0.2, 0.03)); }],                                   // a herald
    [19, 14, at => { for (let i = 0; i < 12; i++) hiss(at + i * 0.13 + (i % 2) * 0.04, 0.05, 240 + (i % 3) * 40, 0.06 * Math.sin((i + 1) / 13 * Math.PI), 3); }],  // a rider down the tilt
    [52, 30, at => { for (let i = 0; i < 4; i++) { tone(330, at + i * 1.5, 2.2, 0.022, 'sine'); tone(331.5 * 2.4, at + i * 1.5, 1.4, 0.008, 'sine'); } }],  // the church bell
    [27, 18, at => { tone(2300, at, 0.5, 0.012, 'sine', 0.62); tone(2200, at + 0.7, 0.45, 0.01, 'sine', 0.62); }],                                         // a hawk
    [15, 12, at => { swell(at, 1.8, 900, 0.035); }],                                                                                                       // the stands stir
  ] : [
    [13, 10, at => { for (let i = 0; i < 3; i++) { tone(1500, at + i * 0.32, 0.2, 0.014, 'sawtooth', 0.55); hiss(at + i * 0.32, 0.18, 2600, 0.02, 4); } }],   // macaws
    [9, 8, at => { [1900, 2400, 2100, 2800].forEach((f, i) => tone(f, at + i * 0.17, 0.14, 0.012, 'sine', 1.15)); }],                                      // a whistling bird
    [44, 30, at => { for (let i = 0; i < 5; i++) tone(150, at + i * 0.55, 0.5, 0.03, 'sawtooth', 0.7, 0.12); }],                                           // a howler, far off
    [31, 22, at => { hiss(at, 0.1, 300, 0.08, 2); for (let i = 0; i < 5; i++) hiss(at + 0.15 + i * (0.1 + i * 0.04), 0.05, 600 + i * 90, 0.04, 3); }],      // stone lets go somewhere and rattles down
    [6, 5, at => { tone(3100, at, 0.06, 0.008, 'sine', 1.3); tone(3300, at + 0.1, 0.06, 0.008, 'sine', 1.3); }],                                            // a tree frog
  ];
  const next = EVENTS.map(([gap, jit]) => 2 + Math.random() * (gap + jit));
  return {
    update(dt) {
      if (!ctx) return;
      const on = live(); master.gain.value += ((on ? 0.9 : 0) - master.gain.value) * Math.min(1, dt * 2);
      if (!on) return; t0 += dt;
      EVENTS.forEach(([gap, jit, play], i) => { if (t0 >= next[i]) { next[i] = t0 + gap + Math.random() * jit; try { play(ctx.currentTime + 0.05); } catch (e) { /* a busy audio thread: skip it */ } } });
    },
    claim(stolen) {
      if (!live()) return; const at = ctx.currentTime + 0.1;
      if (scene === 'table') { hiss(at, 0.05, 900, 0.14, 3); tone(190, at, 0.14, 0.06, 'triangle', 0.7); if (stolen) for (let i = 0; i < 4; i++) hiss(at + 0.2 + i * 0.07, 0.04, 2400, 0.05, 4); }   // a peg knocked into its socket (and the old one rattling off)
      else if (scene === 'tourney') { swell(at, stolen ? 2.6 : 1.9, 1100, stolen ? 0.12 : 0.085); [C5, G5].forEach((f, i) => brass(f, at + 0.1 + i * 0.16, i ? 0.5 : 0.16, 0.035)); if (stolen) swell(at + 0.2, 1.6, 420, 0.06); }   // the stands cheer, a short call
      else { hiss(at, 0.5, 240, 0.14, 1.2); tone(70, at, 0.5, 0.08, 'sine', 0.6); for (let i = 0; i < 6; i++) hiss(at + 0.5 + i * 0.09, 0.07, 3000 + (i % 3) * 500, 0.03, 5); }                     // a slab turns over, wings go up
    },
    win() {
      if (!live()) return; const at = ctx.currentTime + 0.25;
      if (scene === 'table') [C5, E5, G5, C6].forEach((f, i) => { tone(f, at + i * 0.13, 0.6, 0.04, 'sine'); tone(f * 2, at + i * 0.13, 0.3, 0.012, 'sine'); });                                    // a music box
      else if (scene === 'tourney') { swell(at, 4, 1000, 0.14); [G4, C5, E5, G5, C6].forEach((f, i) => brass(f, at + i * 0.18, i === 4 ? 1.2 : 0.18, 0.045)); }
      else { tone(98, at, 2.6, 0.07, 'sine'); tone(147, at, 2.6, 0.04, 'sine'); tone(196, at + 0.3, 2.2, 0.03, 'triangle'); hiss(at, 1.4, 200, 0.1, 1); }                                       // a gong down in the ruins
    },
    cheer(k) { if (crowd && ctx) crowd.gain.setTargetAtTime(0.05 + 0.05 * k, ctx.currentTime, 0.3); },
  };
}
