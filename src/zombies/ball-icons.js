// One icon a ball (Rhys, 10 December 2026: the sleeve, the range machine, the tracer and the effect tie together
// by colour and icon). Pure data: SVG path strings on a 24 x 24 grid, drawn stroked (and filled where `fill`),
// used as inline SVG on the sleeves and through Path2D on the machines' canvas plaques.
//
//   iconSVG(id, color)             an <svg> string
//   drawIcon(g, id, x, y, size, color)   onto a 2D canvas context

export const ICONS = {
  standard: { d: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16M9 9.5h.01M13 8.5h.01M15 12h.01M10 13h.01M12 16h.01' },
  cluster: { d: 'M12 6a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2M6 12a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2M18 12a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2M9 17a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2M15 17a2.6 2.6 0 1 0 0 5.2a2.6 2.6 0 1 0 0-5.2', fill: true },
  skipper: { d: 'M2 20h20M3 19c1.5-9 4-9 5.5 0M8.5 19c1.2-6 3-6 4.2 0M12.7 19c.9-4 2.2-4 3.1 0M15.8 19c.6-2.4 1.5-2.4 2.1 0M19.5 17.5a1.6 1.6 0 1 0 .01 0' },
  fire: { d: 'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7c1.5 1.5 2 3 2 4c1-2 1-5 1-8M12 21a2.5 2.5 0 0 0 2.5-2.5c0-2-2.5-3-2.5-5c-1 2-2.5 3-2.5 5A2.5 2.5 0 0 0 12 21' },
  freeze: { d: 'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 5l-2-2M12 5l2-2M12 19l-2 2M12 19l2 2M5.9 8.5l-2.7.8M5.9 8.5l-.8-2.7M18.1 15.5l2.7-.8M18.1 15.5l.8 2.7M5.9 15.5l-2.7-.8M5.9 15.5l-.8 2.7M18.1 8.5l2.7.8M18.1 8.5l.8-2.7' },
  mine: { d: 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 7V3M12 17v4M7 12H3M17 12h4M8.5 8.5L6 6M15.5 15.5L18 18M15.5 8.5L18 6M8.5 15.5L6 18' },
  lure: { d: 'M6 4v8a6 6 0 0 0 12 0V4M6 4h3v8a3 3 0 0 0 6 0V4h3M6 7h3M15 7h3' },
  ray: { d: 'M3 10h9l2-3h4l3 3v3l-3 1h-4l-2 2H8v-3H3zM8 16l-2 5h3l2-5' },
  nuke: { d: 'M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3M12 10L8 3.5A9 9 0 0 0 3 12h7.2M12 10l4-6.5A9 9 0 0 1 21 12h-7.2M10.6 13.5L6.5 20a9 9 0 0 0 11 0l-4.1-6.5', fill: true },
  seeker: { d: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 1v6M12 17v6M1 12h6M17 12h6' },
  arc: { d: 'M13 2L5 13h6l-2 9l9-12h-6z', fill: true },
  hole: { d: 'M12 12m-1 0a1 1 0 1 0 2 0M12 12c3 0 4-2 4-4s-2-4-5-4c-4 0-7 3-7 7c0 5 4 9 9 9c4 0 7-2 8-5M12 12c-2 0-2.5 1.5-2 3c.5 1.6 2.5 2 4 1' },
  sentry: { d: 'M5 21l3-7h8l3 7M8 14l1-4h6l1 4M9 10V7h6v3M15 8.5h7M12 14v7' },
};

export function iconSVG(id, color = 'currentColor', w = 2) {
  const I = ICONS[id] || ICONS.standard;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I.d}" fill="${I.fill ? color : 'none'}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function drawIcon(g, id, x, y, size, color) {
  const I = ICONS[id] || ICONS.standard, p = new Path2D(I.d), k = size / 24;
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(k, k);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = color; g.fillStyle = color;
  if (I.fill) g.fill(p); g.stroke(p); g.restore();
}
