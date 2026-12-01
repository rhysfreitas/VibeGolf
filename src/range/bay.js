// The bay at the tee line between shots (Rhys, 1 December 2026): the turf carousel turns the next pan into the
// window, the platform tilts to the slope, then the next ball rises out of the pan. About two seconds in all, and
// nothing moves once the ball is up: a change while the ball sits there lowers it first. Pure: no DOM, no Three.js.
export const PANS = ['fairway', 'rough', 'sand', 'desert'];          // the carousel's four pans, a quarter turn apart
export const TIME = { lower: 0.35, pan: 0.8, tilt: 0.7, raise: 0.5 };
const ease = t => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function createBay(start = {}) {
  const idx = s => Math.max(0, PANS.indexOf(s));
  const cur = { pan: idx(start.surface), angle: idx(start.surface) * 90, up: start.up || 0, side: start.side || 0, ball: 1 };
  let target = { pan: cur.pan, up: cur.up, side: cur.side };
  let phase = 'ready', t = 0, from = null;
  const differs = () => target.pan !== cur.pan || target.up !== cur.up || target.side !== cur.side;
  function enter(p) {
    phase = p; t = 0;
    if (p === 'pan') {
      if (target.pan === cur.pan) return enter('tilt');
      const d = ((target.pan - cur.pan + 6) % 4) - 2;               // the short way round: -2..1 quarters
      from = { angle: cur.angle, to: cur.angle + d * 90, pan: target.pan };
    } else if (p === 'tilt') {
      if (target.up === cur.up && target.side === cur.side) return enter('raise');
      from = { up: cur.up, side: cur.side, toUp: target.up, toSide: target.side };
    }
  }
  return {
    get phase() { return phase; },
    get ready() { return phase === 'ready'; },
    // the props' pose: the pan in the window, the carousel's angle (degrees), the tilt (percent), the ball 0..1 risen
    get state() { return { surface: PANS[cur.pan], angle: cur.angle, up: cur.up, side: cur.side, ball: cur.ball }; },
    // what the golfer picked; the bay gets there on its own time
    set(c) {
      target = { pan: c.surface != null ? idx(c.surface) : target.pan, up: c.up ?? target.up, side: c.side ?? target.side };
      if (phase === 'ready' && differs()) enter('lower');
    },
    // the ball in the window has been hit: the bay waits, empty, for next()
    shot() { cur.ball = 0; phase = 'spent'; },
    // set up the next ball (after a shot comes to rest)
    next() { if (phase === 'spent') enter('pan'); },
    step(dt) {
      if (phase === 'ready' || phase === 'spent') return;
      t += dt;
      if (phase === 'lower') {
        cur.ball = Math.max(0, cur.ball - dt / TIME.lower);
        if (cur.ball <= 0) enter('pan');
      } else if (phase === 'pan') {
        const k = Math.min(1, t / TIME.pan); cur.angle = from.angle + (from.to - from.angle) * ease(k);
        if (k >= 1) { cur.angle = ((from.to % 360) + 360) % 360; cur.pan = from.pan; enter('tilt'); }
      } else if (phase === 'tilt') {
        const k = Math.min(1, t / TIME.tilt), e = ease(k);
        cur.up = from.up + (from.toUp - from.up) * e; cur.side = from.side + (from.toSide - from.side) * e;
        if (k >= 1) { cur.up = from.toUp; cur.side = from.toSide; enter(differs() ? 'pan' : 'raise'); }
      } else if (phase === 'raise') {
        if (differs()) { enter('lower'); return; }                  // changed again while it was coming up: down first
        cur.ball = Math.min(1, cur.ball + dt / TIME.raise);
        if (cur.ball >= 1) { phase = 'ready'; if (differs()) enter('lower'); }
      }
    },
  };
}
