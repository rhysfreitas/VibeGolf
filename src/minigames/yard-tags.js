// Yardage tags over targets in a mini game's 3D view (global THREE): a small dark pill with the number each target
// plays, and a gold one for the target the player picked. Rhys, 18 December 2026: with a real swing you're looking at
// the ball, not picking targets on the screen, so the yardages have to be in the view (Cannon Duel's tags, shared).
// Styles: .vg-yards in styles/minigame.css (hidden on the start and end screens).
//   const tags = createYardTags(camera, stage);   tags.set([{ p: [x, y, z], text: '125', on: false, warn: false }, ...])
//   tags.set([]) hides them all. Call it every frame while they show: it only moves what it already has.
export function createYardTags(camera, stage) {
  const host = document.createElement('div'); host.className = 'vg-yards'; document.body.appendChild(host);
  const els = [], V = new THREE.Vector3();
  function set(list) {
    const w = stage.clientWidth, h = stage.clientHeight;
    while (els.length < list.length) { const e = document.createElement('span'); host.appendChild(e); els.push(e); }
    for (let i = 0; i < els.length; i++) {
      const e = els[i], t = list[i];
      if (t) { V.set(t.p[0], t.p[1], t.p[2]).project(camera); }
      if (!t || V.z > 1 || Math.abs(V.x) > 1.2 || Math.abs(V.y) > 1.2) { if (e.style.display !== 'none') e.style.display = 'none'; continue; }
      const x = (V.x + 1) / 2 * w, y = (1 - V.y) / 2 * h;
      e.style.display = ''; e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      const cls = (t.on ? 'on' : '') + (t.warn ? ' warn' : ''); if (e.className !== cls) e.className = cls;
      const txt = String(t.text); if (e.textContent !== txt) e.textContent = txt;
    }
  }
  return { set, el: host };
}
