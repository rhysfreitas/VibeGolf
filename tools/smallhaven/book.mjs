// node tools/smallhaven/book.mjs : the plan book PDF (out/smallhaven-plan-book-r<ROUND>.pdf), white landscape pages:
// a cover with the house and grounds, the course card, what moved and what is open, the course at a glance, the
// checks, then one page a hole (three views through the game's camera across the top; the plan, how it plays, the
// profile and the green under them). Needs sample.mjs, plans.py, views.mjs (b<n>_* views) and out/review.txt (relief,
// alike, spread) first, and JPEG copies of the views, plans and map:
// python3 -c "from PIL import Image; import glob; [Image.open(f).convert('RGB').save(f[:-4] + '.jpg', quality=84) for f in glob.glob('out/views/b*.png') + glob.glob('out/plan*.png') + ['out/map.png']]"
// (After tools/cloudrest/book.mjs.)
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { COURSE as CRS, HOLES as HH } from './holes.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), OUT = path.join(HERE, 'out');
const D = JSON.parse(fs.readFileSync(`${OUT}/grid/holes.json`)), TEES = D.teeSets, YD = 0.9144;
for (const h of D.holes) { const q = HH[h.n - 1]; h.words = q.words; h.card = q.card; h.green = { ...h.green, style: q.green.style }; }   // the words as holes.mjs has them now
const ROUND = process.env.ROUND || '1', DATE = process.env.DATE || '7 December 2026', BACK = D.back;
const NEW = process.env.NEW ? JSON.parse(fs.readFileSync(process.env.NEW)) : null;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const img = f => `file://${OUT}/${f}`;
const shape = h => {
  if (h.shape) return h.shape;   // round 3 on: each hole names its own shape in holes.mjs
  const L = h.line; if (L.length < 3) return h.par === 3 ? 'One shot' : 'Straight';
  const turns = []; for (let i = 1; i < L.length - 1; i++) { const a = [L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]], b = [L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]];
    // x right, -z downrange: a right turn has a positive cross product
    const cr = a[0] * b[1] - a[1] * b[0]; turns.push(cr > 0 ? 'R' : 'L'); }
  return turns.length === 1 ? `Dogleg ${turns[0] === 'R' ? 'right' : 'left'}` : turns.join('') === 'LR' ? 'S-bend (left, then right)' : turns.join('') === 'RL' ? 'S-bend (right, then left)' : 'Bends ' + turns.join(' ');
};
const lines = n => Array.from({ length: n }, () => '<div class="rule"></div>').join('');
const card = h => `<table class="card"><tr>${TEES.map(t => `<th><span class="dot" style="background:${t.color}"></span>${t.name}</th>`).join('')}</tr>
  <tr>${TEES.map(t => `<td>${h.yards[t.id]}</td>`).join('')}</tr></table>`;
const height = h => { const dh = h.pinY - h.teeY; return `${dh >= 0 ? '+' : '−'}${Math.abs(dh).toFixed(0)} m`; };
const toYd = m => Math.round(m / YD);

const css = `
@page { size: 11in 8.5in; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font-family: 'DejaVu Sans', 'Helvetica', sans-serif; color: #222; background: white; }
.page { width: 11in; height: 8.5in; padding: 0.32in 0.38in; position: relative; page-break-after: always; overflow: hidden; background: white; }
.page:last-child { page-break-after: auto; }
h1 { font-size: 34pt; margin: 0; letter-spacing: 0.02em; font-weight: 700; }
h2 { font-size: 17pt; margin: 0; }
h3 { font-size: 9.5pt; margin: 8pt 0 3pt; text-transform: uppercase; letter-spacing: 0.06em; color: #555; }
p { font-size: 8.6pt; line-height: 1.34; margin: 0 0 4pt; }
.small { font-size: 7.4pt; color: #555; }
.ov p { font-size: 7.9pt; line-height: 1.28; margin-bottom: 3pt; }
.ov h3 { margin-top: 5pt; }
.foot { position: absolute; bottom: 0.16in; left: 0.38in; right: 0.38in; font-size: 7pt; color: #777; display: flex; justify-content: space-between; }
.rule { border-bottom: 0.6pt solid #b8b8b8; height: 0.25in; }
.card { border-collapse: collapse; }
.card th, .card td { border: 0.6pt solid #999; padding: 1.5pt 7pt; font-size: 7.8pt; text-align: center; }
.card th { font-weight: 600; background: #f6f6f4; }
.dot { display: inline-block; width: 7pt; height: 7pt; border-radius: 50%; border: 0.6pt solid #333; margin-right: 3pt; vertical-align: -0.5pt; }
.head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12pt; height: 0.5in; }
.head .facts { font-size: 8.6pt; color: #333; display: flex; gap: 12pt; margin-top: 2pt; }
.head .facts b { font-weight: 600; }
.views { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.1in; margin-top: 0.08in; }
.view img { width: 100%; height: 1.3in; object-fit: cover; object-position: center 60%; border: 0.6pt solid #333; display: block; }
.view .cap { font-size: 7.2pt; margin-top: 1.5pt; color: #333; }
.view .cap b { font-weight: 600; }
.body { display: grid; grid-template-columns: 3.3in 1fr; gap: 0.2in; margin-top: 0.06in; height: 4.5in; }
.plan img { width: 3.3in; height: 4.45in; object-fit: contain; object-position: center top; border: 0.6pt solid #888; display: block; }
.glance table.sc { font-size: 6.9pt; } .glance table.sc th, .glance table.sc td { padding: 1.2pt 3pt; } .glance .ov p { font-size: 7.2pt; }
.side { display: flex; flex-direction: column; min-height: 0; }
.side p { font-size: 6.9pt; line-height: 1.2; margin-bottom: 1.5pt; }
.side p.small { font-size: 7pt; }
.side p.kv { font-size: 7pt; line-height: 1.2; margin: 0 0 1.5pt; }
.kv b { display: inline-block; min-width: 0.5in; font-weight: 600; }
.side img.prof { width: 100%; max-height: 1.5in; object-fit: contain; object-position: left top; border: 0.6pt solid #ddd; margin-top: 3pt; display: block; }
.notes { border: 0.6pt solid #333; padding: 3pt 8pt; margin-top: 5pt; flex: 1; min-height: 0.36in; overflow: hidden; }
.gn { display: flex; gap: 6pt; flex: none; margin-top: 4pt; }
.gn .gimg { width: 1.05in; flex: none; }
.gn .gimg img { width: 1.05in; height: 1.05in; border: 0.6pt solid #ddd; display: block; }
.gn .gimg .cap { font-size: 6.3pt; color: #555; line-height: 1.2; margin-top: 1.5pt; }
.gn img.prof { flex: 1; min-width: 0; width: auto; margin-top: 0; }
.notes .t { font-size: 7.4pt; text-transform: uppercase; letter-spacing: 0.06em; color: #555; }
table.sc { border-collapse: collapse; width: 100%; font-size: 7.6pt; }
table.sc th, table.sc td { border-bottom: 0.6pt solid #ccc; padding: 1.8pt 4pt; text-align: center; }
table.sc th { border-bottom: 1pt solid #555; font-weight: 600; }
table.sc td.l, table.sc th.l { text-align: left; }
table.sc td.l b { white-space: nowrap; }
.legend { display: flex; flex-wrap: wrap; gap: 4pt 12pt; font-size: 7.4pt; margin-top: 4pt; }
.tips { color: #777; font-style: italic; }
table.cc { border-collapse: collapse; width: 100%; margin-top: 8pt; }
table.cc th { text-align: left; vertical-align: top; width: 1.35in; font-size: 8pt; font-weight: 600; padding: 3.5pt 8pt 3.5pt 0; border-top: 0.6pt solid #bbb; text-transform: uppercase; letter-spacing: 0.04em; color: #444; }
table.cc td { font-size: 8.2pt; line-height: 1.3; padding: 3.5pt 0; border-top: 0.6pt solid #bbb; }
.hc { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1pt 12pt; margin-top: 4pt; padding: 3pt 0; border-top: 0.8pt solid #444; border-bottom: 0.6pt solid #bbb; }
.hc p { font-size: 6.9pt; line-height: 1.22; margin: 0; }
.hc p.st { grid-column: 1 / -1; font-size: 7.6pt; font-style: italic; }
.hc b { font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; font-size: 6.3pt; color: #444; margin-right: 3pt; font-style: normal; }
.hc p.dec { color: #8a2d1c; }
pre.mono { font-family: 'DejaVu Sans Mono', monospace; font-size: 5.6pt; line-height: 1.32; white-space: pre-wrap; margin: 0; }
.legend span i { display: inline-block; width: 12pt; height: 8pt; border: 0.5pt solid #777; margin-right: 3pt; vertical-align: -1pt; }
`;
const SW = { boards: '#e0c294', stone: '#dbd9d1', counter: '#b3b3b8', rug: '#dbbdc7', fairway: '#9ed180', firstcut: '#b3d18f', green: '#80d966', rough: '#dbd6eb', uncut: '#8ca866', sand: '#f7edc7', water: '#94c2e0', fall: '#fadbd6', wall: '#615c59' };
const CHECKS = fs.readFileSync(`${OUT}/grid/checks.txt`, 'utf8').split('\n');
const REVIEW = fs.existsSync(`${OUT}/review.txt`) ? fs.readFileSync(`${OUT}/review.txt`, 'utf8') : '';

const pages = [];
const tot = k => D.holes.reduce((a, h) => a + h.yards[k], 0), par = D.holes.reduce((a, h) => a + h.par, 0), tips = D.holes.reduce((a, h) => a + h.tipsYards, 0);
pages.push(`<div class="page">
  <div style="display:grid; grid-template-columns: 4.7in 1fr; gap:0.3in; height:100%">
    <img src="${img('map.jpg')}" style="width:4.7in; height:7.75in; border:0.6pt solid #888; object-fit:contain; background:white">
    <div style="display:flex; flex-direction:column">
      <h1>Smallhaven</h1>
      <p style="font-size:11pt; margin:4pt 0 10pt">The house course: you are about an inch tall in a courtyard house on a sunny afternoon. Everything is what it is, sixty times bigger, and nothing moves.</p>
      <p class="small">Plan book · round ${ROUND} · ${DATE}<br>Par ${par} · ${tot(BACK).toLocaleString()} yd from the Marble tees · ×60 (1 m real = 60 m of course)</p>
      <h3>What this round is</h3>
      <p>The approved routing and hole cards (6 December) drawn on the house for the first time: the house and grounds in real metres (the approved plan) with every piece of furniture a hole uses, the four tee sets and the Thimble tips on every hole, the greens as the things that are greens (a play rug, the landing's rug, a placemat, the felt, an atlas, a doormat, a beach towel, two mown patches), the mown fairways, first cut and uncut grass outside, the falls, targets. Every shot is flown with the game's physics as round 0 settled it: hard floors and the treads as today's fairway, walls and furniture that give the ball back (45% drop at their foot), the cushions and the timbers playing it straight back, a fall as penalty ground.</p>
      <p>The views are through the game's own camera (3.2 m behind the ball, 1.55 m up) on plain shapes; the art pass comes after the blockout. Page 3 lists what moved from the layout doc and what is open for you.</p>
      <h3>Reading the plans</h3>
      <div class="legend">${Object.entries({ boards: 'Floorboards (fairway)', stone: 'Stone, paving (fairway)', counter: 'The counter (fairway)', rug: 'Rugs (fairway)', fairway: 'Mown lawn (fairway)', firstcut: 'First cut', uncut: 'Uncut lawn, 20 ft (a hack out)', green: 'Green', rough: 'Soft (the duvet, the bed, books: rough)', sand: 'Flour, sand, clippings', water: 'Water (a stroke)', fall: 'A fall (a stroke, a drop on top; hatched)', wall: 'Walls, and what rises through the ceiling' }).map(([k, v]) => `<span><i style="background:${SW[k]}"></i>${v}</span>`).join('')}</div>
      <p class="small" style="margin-top:6pt">North up. Dashed gold: the playing lines (brown on the map: the holes inside). Outlines: the furniture. Contours on the lawn every metre.</p>
    </div>
  </div>
  <div class="foot"><span>Smallhaven · VibeGolf</span><span>1</span></div>
</div>`);

const C = CRS.card || {};
const cardRows = [['Hook', C.hook], ['Skeleton', C.skeleton], ['Classics', C.classics], ['Decisions', C.decisions], ['Landmarks', C.landmarks], ['Rhythm', C.rhythm], ['Fairway forms', C.forms], ['Height forms', C.heights], ['Dials', C.dials], ['New and borrowed', C.newBorrowed], ['Tips tee', `The ${CRS.tipsSet ? CRS.tipsSet.name : 'tips'} tees, a fifth set at tour length (${tips.toLocaleString()} yd), in the data on every hole and switched off: nothing shows in the game until it is turned on.`]].filter(r => r[1]);
pages.push(`<div class="page"><h2>The course card</h2>
  <table class="cc">${cardRows.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>
  <div class="notes" style="margin-top:8pt"><div class="t">Notes</div>${lines(3)}</div>
  <div class="foot"><span>Smallhaven · plan book round ${ROUND}</span><span>2</span></div></div>`);
const OPEN = JSON.parse(fs.readFileSync(path.join(HERE, `round${ROUND}-notes.json`)));
pages.push(`<div class="page"><h2>What moved from the layout doc, and what is open</h2>
  <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.3in; margin-top:6pt">
    <div><h3>Moved from the layout doc and the house plan (the lines and pins are the approved ones)</h3>${OPEN.moved.map(t => `<p>${esc(t)}</p>`).join('')}</div>
    <div><h3>Open for you</h3>${OPEN.open.map((t, i) => `<p><b>${i + 1}.</b> ${esc(t)}</p>`).join('')}<div class="notes" style="margin-top:8pt; min-height:1.6in"><div class="t">Notes</div>${lines(6)}</div></div>
  </div>
  <div class="foot"><span>Smallhaven · plan book round ${ROUND}</span><span>3</span></div></div>`);

const GREEN = { 1: 'The play rug', 2: 'The landing\'s rug', 3: 'A placemat', 4: 'The felt', 5: 'The atlas', 6: 'The doormat', 7: 'A beach towel', 8: 'Mown lawn', 9: 'Fresh-mown lawn' };
const side = g => g.angle > 8 ? `${g.angle}° R` : g.angle < -8 ? `${-g.angle}° L` : 'straight';
const rows = D.holes.map(h => `<tr><td>${h.n}</td><td class="l"><b>${esc(h.name)}</b></td><td>${h.par}</td>${TEES.map(t => `<td>${h.yards[t.id]}</td>`).join('')}<td class="tips">${h.tipsYards}</td><td>${height(h)}</td><td>+${h.rise} / −${h.fall}</td><td class="l">${shape(h)}</td>
  <td>${h.greenArea}</td><td class="l">${esc(GREEN[h.n])}</td><td class="l">${h.targets.map(t => `${esc(t.name)} ${t.width ? t.width + ' m' : ''}`).join(', ') || '–'}</td></tr>`).join('');
const p3 = D.holes.filter(h => h.par === 3).map(h => `the ${h.n === 2 ? '2nd' : h.n + 'th'} ${h.yards[BACK]} yd is a tour ${h.plays.marble.tour.club}, an amateur's ${h.plays.marble.am.club}`).join('; ');
const hc = h => h.card || {};
const rows2 = D.holes.map(h => `<tr><td>${h.n}</td><td class="l"><b>${esc(h.name)}</b></td><td class="l">${esc(hc(h).form || '')}</td><td class="l">${esc(hc(h).height || '')}</td><td class="l">${esc(hc(h).dial || '')}</td><td class="l">${/^None/.test(hc(h).decision) ? '–' : esc(hc(h).decision.split(':')[0])}</td><td class="l">${esc(hc(h).hazard || '')}</td><td class="l">${esc(hc(h).surround || '')}</td></tr>`).join('');
pages.push(`<div class="page glance">
  <h2>The course at a glance</h2>
      <table class="sc" style="margin-top:4pt"><tr><th>#</th><th class="l">Hole</th><th>Par</th>${TEES.map(t => `<th><span class="dot" style="background:${t.color}"></span>${t.name}</th>`).join('')}<th class="tips">Thimble*</th><th>Tee to green</th><th>Climbs / drops</th><th class="l">Shape</th><th>Green m²</th><th class="l">The green</th><th class="l">Landing areas (fairway width)</th></tr>${rows}
      <tr><td></td><td class="l"><b>Total</b></td><td><b>${par}</b></td>${TEES.map(t => `<td><b>${tot(t.id).toLocaleString()}</b></td>`).join('')}<td class="tips"><b>${tips.toLocaleString()}</b></td><td></td><td></td><td></td><td></td><td></td><td></td></tr></table>
  <p class="small" style="margin-top:3pt">* The Thimble tips tees: a fifth set at tour length, in the data and switched off (the hollow ring on the plans). Par 3s from Marble: ${p3}.</p>
  <table class="sc" style="margin-top:6pt"><tr><th>#</th><th class="l">Hole</th><th class="l">Fairway form</th><th class="l">Height form</th><th class="l">Dial pushed</th><th class="l">Decision</th><th class="l">Hazard sits</th><th class="l">Round the green</th></tr>${rows2}</table>
  <div class="ov" style="display:grid; grid-template-columns: 1fr 1fr; gap: 0.3in; margin-top:4pt">
    <div>
      <h3>Reading the plans</h3>
      <p class="small">North up. Dots: the four tees; the hollow ring is the tips spot. Blue dots: targets (red: the bold one), with yards from the Marble tee. Numbers along the line: yards to the green. A flag on the first pin, crosses on the others; a red diamond: a drop zone. Profiles: the ground along the line coloured by surface, a ceiling or roof over it as a brown bar; red a tour drive (167 mph), blue 150 mph, flown with the game's physics (▼ where each stops).</p>
    </div>
    <div>
      <h3>Reading the views</h3>
      <p class="small">Through the game's own camera (3.2 m behind the ball, 1.55 m up, 50° high): from the back tee, from the landing area (on a par 3, the forward tee) and short of the green. The house's boxes with real textures at real size (a floorboard is 7 m wide), the afternoon sun through the windows, uncut lawn as a raised sward 6 m high.</p>
    </div>
  </div>
  <div class="foot"><span>Smallhaven · plan book round ${ROUND}</span><span>4</span></div>
</div>`);
// the checks, as run
const chk = CHECKS.filter(l => /forced carry|bold|drive from|from (marble|jack|button|bead|The)|green:|^!/.test(l));
pages.push(`<div class="page"><h2>The checks, as run</h2>
  <div style="display:grid; grid-template-columns: 1.25fr 1fr; gap:0.25in; margin-top:4pt">
  <div><h3>sample.mjs: shots, carries, greens (a line starting ! breaks a rule; tees, tips, pins and landing widths are on each hole's page)</h3><pre class="mono">${esc(chk.join('\n'))}</pre></div>
  <div><h3>relief.mjs, alike.mjs, spread.mjs</h3><pre class="mono">${esc(REVIEW)}</pre></div></div>
  <div class="foot"><span>Smallhaven · plan book round ${ROUND}</span><span>5</span></div></div>`);

let pg = 6;
const hcard = h => { const c = h.card || {}, w = h.words || {}; if (!h.card) return '';
  return `<div class="hc"><p class="st"><b>Story</b>${esc(w.story || '')}</p><p><b>Type</b>${esc(c.type)}; ${esc(c.form)}</p><p><b>Height form</b>${esc(c.height)}</p><p><b>Dial</b>${esc(c.dial)}</p><p><b>Feature</b>${esc(c.feature)}: ${esc(c.job)}</p><p class="${/^None/.test(c.decision) ? '' : 'dec'}"><b>Decision</b>${esc(c.decision)}</p><p><b>Shots</b>${c.shots.tee ? 'Tee: ' + esc(c.shots.tee) + '. ' : ''}Approach: ${esc(c.shots.approach)}</p><p><b>Miss map</b>${esc(c.miss)}</p><p><b>Tee view</b>${esc(c.view)}</p><p><b>Ground</b>${esc(c.ground)}</p></div>`; };
const mine = n => CHECKS.filter(l => new RegExp(`^[ !] ${n} (pin|tee|tips|landing widths|forced)`).test(l)).map(l => l.replace(new RegExp(`^([ !]) ${n} `), '$1 '));
for (const h of D.holes) {
  const w = h.words, dr = h.drives || {};
  const drv = h.par === 3 ? `<p class="small">From each tee, the club that finishes nearest the pin: ${TEES.map(t => `${t.name} ${h.yards[t.id]} yd a tour ${h.plays[t.id].tour.club} / an amateur's ${h.plays[t.id].am.club}`).join('; ')}.</p>`
    : `<p class="small">Drives from Marble at ${esc(h.targets.find(t => !t.bold && !t.layup).name)}: tour ${toYd(dr.tour.carry)} yd carry, ${toYd(dr.tour.total)} total, finishing on ${dr.tour.rest}${dr.tour.rocks ? ' (off a wall)' : ''}; 150 mph ${toYd(dr.mid.carry)} carry, ${toYd(dr.mid.total)} total, on ${dr.mid.rest}.${h.bold ? ` The bold line (${h.bold.from ? 'from ' + esc(h.bold.from) : 'from the tee'}): ${h.bold.carry ? 'a carry of ' + h.bold.carry + ' yd over penalty ground; ' : ''}${Object.entries(h.bold.drives).map(([k, v]) => `${k === 'mid' ? (v.club === 'DR' ? '150 mph' : 'an amateur ' + v.club) : 'a tour ' + v.club} finishes on ${v.rest}`).join(', ')}.` : ''}</p>`;
  const first = h.targets.filter(t => !t.bold && !t.layup)[0];
  const caps = { tee: `<b>From the back tee</b>${first ? ', toward ' + esc(first.name) : ''}`, land: h.par === 3 ? `<b>From the forward tee</b> (${h.yards.bead} yd)` : `<b>From ${esc(first.name)}</b>`, green: '<b>Short of the green</b>' };
  pages.push(`<div class="page">
    <div class="head"><div><div class="small">Hole ${h.n}</div><h2>${esc(h.name)}</h2>
      <div class="facts"><span><b>Par ${h.par}</b></span><span>${esc(h.shape)}</span><span>${height(h)} tee to green (climbs ${h.rise} m, drops ${h.fall} m)</span></div></div>${card(h)}</div>
    ${hcard(h)}
    <div class="views">${['tee', 'land', 'green'].map(v => `<div class="view"><img src="${img('views/b' + h.n + '_' + v + '.jpg')}"><div class="cap">${caps[v]}</div></div>`).join('')}</div>
    <div class="body">
      <div class="plan"><img src="${img('plan' + h.n + '.jpg')}"></div>
      <div class="side">
        <p>${esc(w.plays)}</p>
        <p class="kv"><b>Safe</b> ${esc(w.safe)}</p>
        ${w.bold ? `<p class="kv"><b>Bold</b> ${esc(w.bold)}</p>` : ''}
        <p class="kv"><b>A miss</b> ${esc(w.miss)}</p>
        <p class="kv"><b>Green</b> ${esc(GREEN[h.n])}, ${h.greenArea} m². ${esc(h.card.surround)}.</p>
        <pre class="mono" style="border-top:0.6pt solid #bbb; padding-top:2pt; margin-top:2pt">${esc([`Targets: ${h.targets.map(t => `${t.name} ${t.d} yd, ${t.width} m wide, ${t.toPin} yd left`).join(' · ') || 'the green'}`, ...mine(h.n)].join('\n'))}</pre>
        ${drv}
        <div class="gn"><img class="prof" src="${img('prof' + h.n + '.png')}"><div class="gimg"><img src="${img('green' + h.n + '.png')}"><div class="cap">The green: 10 cm contours where it has any; the first pin red.</div></div></div>
        <div class="notes"><div class="t">Notes</div>${lines(3)}</div>
      </div>
    </div>
    <div class="foot"><span>Smallhaven · hole ${h.n} · ${esc(h.name)}</span><span>${pg++}</span></div></div>`);
}

const html = `<!doctype html><html><head><meta charset="utf-8"><title>Smallhaven plan book</title><style>${css}</style></head><body>${pages.join('\n')}</body></html>`;
fs.writeFileSync(`${OUT}/book.html`, html);
const pdf = `${OUT}/smallhaven-plan-book-r${ROUND}.pdf`;
execFileSync('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, `file://${OUT}/book.html`], { stdio: 'ignore', timeout: 300000 });
console.log(pdf, (fs.statSync(pdf).size / 1e6).toFixed(1) + ' MB', pages.length, 'pages');
