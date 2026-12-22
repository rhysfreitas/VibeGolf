// Trouble Shooters, scene 1: Greenkeeper's Nightmare (pure data). Approved as a grey-box on 12 December 2026
// (claude/status-greenkeepers-nightmare.md; the picks in claude/trouble-shooters-picks-2026-12-12.md).
// You hit from the greenkeeper's barn at the top of a long slope; twelve greens lie in the valley below, every one in
// view and tilted toward you. Gophers dig up the outer greens and tunnel inward to the championship green, the Island.

import { sm, gauss, shelf, padded, landOf } from './ground.js';

export const ID = 'greenkeeper';
export const NAME = "Greenkeeper's Nightmare";
export const BLURB = "Gophers are tunnelling toward the championship green. Land a ball on a green to chase its gopher off before one reaches the Island.";
export const WORDS = {
  thing: 'gopher', things: 'gophers', spot: 'green', goal: 'the Island', goalLong: 'the championship green',
  spawn: 'Gopher on', clear: 'CHASED OFF!', heart: 'RIGHT ON IT!', direct: 'BONK!', knock: 'Rattled', cutoff: 'CUT OFF!',
  heading: 'tunnelling to', over: 'THEY REACHED THE ISLAND', overSub: 'A gopher is on the championship green',
  alarm: 'THE ISLAND!', alarmSub: 'A gopher is tunnelling to the championship green',
  rules: [
    'Gophers pop up on the outer greens and <b>tunnel inward</b>, green to green. If one reaches <b>the Island</b>, the championship green, the run is over.',
    'Land a ball <b>on a green</b> to rattle its gopher (down a stage). Land it <b>close to the gopher</b>, or hit the gopher itself, and it is gone.',
    'A dark trail shows where a gopher is heading. Land on <b>that green</b> first to cut it off.',
    'It counts where the ball lands. Waves get bigger; there is a short calm when the course is clear.',
  ],
};
export const HEART = 'random';     // the gopher pops up at a random spot on its green
export const DIRECT = true;        // the gopher itself can be hit in flight
export const WATER = -24.1;
export const PITCH = -0.045;       // the tee camera looks a little down, into the valley

const HILLS = [[-62, 70, 26, 30, 13], [-92, 150, 24, 40, 24], [66, 84, 26, 30, 14], [96, 158, 24, 42, 26], [-30, 236, 46, 30, 16], [40, 246, 50, 30, 20], [0, 300, 120, 40, 34],
  [-112, 60, 34, 60, 30], [116, 70, 34, 60, 30], [-128, 190, 40, 70, 40], [132, 200, 40, 70, 42],
  [20, 131, 10, 7, 3.2], [-16, 122, 9, 6, 2.4], [-6, 172, 15, 7, 3.5], [-41, 206, 16, 8, 4], [34, 217, 17, 8, 4.5], [-40, 89, 9, 6, 2.6], [45, 99, 9, 6, 2.8], [-64, 144, 11, 7, 3], [68, 151, 11, 7, 3]];
const onShelf = shelf(10.5, 1.2);
export function base(x, d) {
  let y = -22 + 0.045 * Math.max(0, d - 150);                       // the valley floor, rising at the far end
  y += 0.0052 * Math.max(0, Math.abs(x) - 18) ** 2 * sm(0, 60, d);  // the sides rise
  y = Math.min(y, 60);
  y += gauss(x, d, 3, 101, 30, 17, -6);                             // the pond's hollow
  for (const [cx, cd, rx, rd, a] of HILLS) y += gauss(x, d, cx, cd, rx, rd, a);
  y += 0.9 * Math.sin(x * 0.071 + d * 0.031) + 0.7 * Math.sin(x * 0.043 - d * 0.057 + 1.3) + 0.35 * Math.sin(x * 0.13 + d * 0.11);
  return onShelf(x, d, y);
}

// the greens: name, x, d, lift over the natural ground, half-width, half-depth, turn
export const SPOTS = [
  ['The Nursery', -17, 43, 1.0, 6.0, 5.2, 0.3],
  ['Cart Barn', 16, 52, 1.0, 6.4, 5.6, -0.25],
  ['The Island', 3, 101, 6.2, 8.4, 7.2, 0.1],
  ['The Shelf', -38, 82, 2.5, 8.4, 6.8, 0.35],   // 7 m in from -45 so it fits a projector's view (18 December 2026)
  ['The Knob', 43, 92, 2.5, 8.4, 6.8, -0.3],
  ['Creekside', -15, 114, 0.8, 10.0, 8.0, 0.15],
  ['The Oak', 21, 123, 1.0, 10.4, 8.4, -0.15],
  ['High Terrace', -60, 134, 3.0, 10.8, 8.4, 0.4],
  ["Crow's Nest", 64, 141, 1.5, 11.2, 8.8, -0.4],
  ['The Saddle', -5, 163, 1.0, 13.6, 10.0, 0],
  ['Home Green', -40, 196, 3.5, 14.4, 10.8, 0.25],
  ['The Summit', 34, 206, 3.5, 15.2, 11.2, -0.2],
].map(([name, x, d, lift, rx, rd, rot], i) => ({ i, n: i + 1, name, x, d, rx, rd, rot, tilt: d < 60 ? 0.05 : d < 130 ? 0.085 : 0.12, y: base(x, d) + lift }));

// the shapes above, then the land as modelled for the picture (crags, banks, the beck's bed): what is drawn is what a ball meets
export const shapesAt = padded(base, SPOTS), land = await landOf(ID);
const h = (x, d) => shapesAt(x, d) + land(x, d);
export const heightAt = h;                                  // (x, d)
export const groundAt = (x, z) => h(x, -z);                 // the physics' ground

// tunnels: the greens a gopher can go between (by number)
export const LINKS = [[1, 3], [1, 4], [2, 3], [2, 5], [3, 6], [3, 7], [4, 6], [4, 8], [5, 7], [5, 9], [6, 10], [7, 10], [8, 11], [9, 12], [10, 11], [10, 12], [6, 8], [7, 9]].map(([a, b]) => [a - 1, b - 1]);
// what they are after: the Island, set up for tomorrow's final (Rhys, 12 December 2026)
export const GOAL = { spot: 2, x: SPOTS[2].x, d: SPOTS[2].d, y: SPOTS[2].y, name: 'The Island' };
// where a wave's gophers come up: the outer greens
export const ENTRY = [7, 8, 10, 11, 3, 4];
export const BEACON = null;
// which way a gopher goes next: toward the Island (fewest tunnels left), a little at random among equals
export function rank(from, to, ctx) { return -ctx.hops[to]; }
