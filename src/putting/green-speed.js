// Green speed: a stimp reading and the green's rolling resistance (physics.js SURFACES.green.crr), both ways.
// Pure, no DOM. The stimpmeter's definition: a ball released down its ramp leaves it rolling at about 1.83 m/s
// (6 ft/s) and on a flat green rolls S feet at stimp S. The roll in physics.js slows a ball by crr · g, so a
// ball at v rolls v² / (2 · crr · g):  crr = v² / (2 · g · S ft).
//
// The default stays at the green's old crr of 0.065, about stimp 8.6, so approach shots, the course tests and
// the design gate don't move until a green speed is chosen.

export const STIMP_V = 1.83;          // m/s off the stimpmeter's ramp, already rolling
export const FT = 0.3048;
export const G = 9.80665;
export const DEFAULT_CRR = 0.065;
export const STIMP_MIN = 8, STIMP_MAX = 13;

export const stimpToCrr = s => (STIMP_V * STIMP_V) / (2 * G * s * FT);
export const crrToStimp = c => (STIMP_V * STIMP_V) / (2 * G * c * FT);
export const DEFAULT_STIMP = crrToStimp(DEFAULT_CRR); // ≈ 8.6

// how far a ball rolling at v m/s goes on a flat green at stimp s (m), and the speed that rolls d metres
export const flatRoll = (v, s = DEFAULT_STIMP) => (v * v) / (2 * G * stimpToCrr(s));
export const speedFor = (d, s = DEFAULT_STIMP) => Math.sqrt(2 * G * stimpToCrr(s) * Math.max(0, d));

// the steepest slope (rise over run) a ball comes to rest on at stimp s: the roll stops when 5/7 · slope < crr
export const restSlope = (s = DEFAULT_STIMP) => (7 / 5) * stimpToCrr(s);
