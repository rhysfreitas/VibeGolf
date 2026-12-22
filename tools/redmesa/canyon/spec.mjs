// The nine holes, laid on the land in land.py. x east, y north, metres, heights over the river.
//   fw     fairway pieces: [x, y, left, right] looking along play
//   green  lobes [x, y, rx, ry, rot]; gz height, gt fall toward the player, gs side fall, ct contour (see fine() in land.py)
//   bk     bunkers, each a list of lobes [x, y, rx, ry, rot]; ws: sand that plays as a waste area, [x, y, half width] lines
//   tees   { set: [x, y, height or null = as the ground lies] }; tips the same; targets, the bold ones marked
//   idea   what the sand does ("Bunkers with ideas", docs/COURSE-DESIGN.md)
import fs from 'fs';
const B = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const H = [
{ n: 1, name: 'Rimrock', par: 4, line: [[775, 415], [772, 640], [827, 766]], bold: [[775, 415], [797, 672], [827, 766]],
  fw: [[[765, 527, 9, 9], [763, 556, 21, 13], [766, 592, 23, 24], [770, 632, 34, 23], [776, 664, 24, 23], [785, 690, 16, 19], [795, 712, 17, 11], [806, 732, 9, 10], [816, 748, 8, 9]]],
  green: [[822, 760, 7, 6.5, .7], [828, 769, 8, 7.5, .4], [831, 779, 6.5, 6, -.3]], gz: 70.5, gt: .02, gs: -.008, ct: [['tier', 7, .3, 4]],
  bk: [[[803, 636, 3.4, 7, .05], [805.5, 650, 4.2, 8, -.08], [804.5, 664, 3.6, 6.5, .1], [807, 677, 4.4, 7.5, 0], [809, 690, 3.2, 5, -.1]], [[731, 640, 7, 4.6, .4], [738, 647, 5.4, 4.4, -.3], [733, 654, 4.4, 3.4, .2]], [[781, 716, 5.5, 3.6, .6], [787, 723, 4.4, 3.4, .3]]],
  idea: ['The saver', 'A long bunker on the canyon side of the landing area. It takes the greedy drive that would have gone over the edge. A short one stands 45 yards in front of the green and looks as if it is at it.'],
  tees: { canyon: [775, 415, 79.5], mesa: [764, 438, null], sage: [756, 474, null], lizard: [738, 502, null] }, tips: [777, 389, 80],
  targets: [['Left of the canyon', [767, 628]], ['Over the corner', [788, 658], 1]] },
{ n: 2, name: 'The Leap', par: 5, line: [[890, 936], [945, 1147], [1090, 1288], [1181, 1318]], bold: [[890, 936], [948, 1158], [1181, 1318]],
  fw: [[[903, 1018, 9, 9], [912, 1048, 21, 14], [925, 1082, 21, 26], [938, 1118, 23, 29], [947, 1145, 30, 24], [954, 1168, 17, 16]],
    [[1032, 1252, 10, 11], [1056, 1280, 22, 16], [1090, 1299, 20, 18], [1128, 1312, 18, 16], [1158, 1316, 11, 12]], [[1032, 1216, 10, 12], [1062, 1226, 18, 20], [1098, 1238, 18, 18], [1132, 1262, 15, 17], [1156, 1292, 11, 10]]],
  green: [[1176, 1316, 10, 9, .5], [1187, 1326, 9, 8, .3], [1189, 1311, 8, 7, 0]], gz: 36.3, gt: .022, gs: .006, ct: [['spine', 0, .3, 5]],
  bk: [[[1082, 1257, 8, 5.4, .5], [1095, 1265, 9.5, 6.2, .45], [1108, 1276, 7.5, 5, .7], [1090, 1271, 4.4, 3.6, .2]], [[898, 1092, 4.6, 7.5, .1], [895, 1105, 5.6, 6, .3], [901, 1117, 4, 5.4, 0]], [[1172, 1297, 6.5, 4, .5], [1181, 1300, 4.4, 3.4, .2]]],
  idea: ['The centre bunker', 'One big bunker in the middle of the lower fairway, where a lay-up wants to finish. Left of it is wider; right of it is shorter and opens the green.'],
  tees: { canyon: [890, 936, 78], mesa: [884, 966, null], sage: [874, 1000, null], lizard: [868, 1040, null] }, tips: [882, 906, 78],
  targets: [['The lip', [946, 1143]], ['Left of the sand', [1084, 1296]], ['Right of the sand', [1090, 1240]]] },
{ n: 3, name: 'The Dead River', par: 4, line: [[1229, 1312], [1352, 1433], [1503, 1330]], bold: [[1229, 1312], [1503, 1330]],
  fw: [[[1262, 1352, 9, 9], [1276, 1384, 19, 13], [1306, 1414, 18, 17], [1346, 1433, 24, 18], [1388, 1438, 19, 17], [1420, 1438, 13, 10]], [[1448, 1404, 10, 12], [1466, 1390, 18, 14], [1482, 1370, 13, 13], [1493, 1351, 9, 9]]],
  green: [[1503, 1333, 8, 9.5, .2], [1497, 1320, 8, 6.5, .3], [1508, 1344, 6, 6, 0]], gz: 29.3, gt: .02, gs: 0, ct: [['swale', 0, .28, 4]],
  ws: [[[1294, 1348, 3], [1312, 1380, 5], [1342, 1406, 5.5], [1378, 1413, 6.5], [1410, 1416, 7], [1436, 1424, 8], [1460, 1428, 7], [1488, 1414, 6], [1512, 1392, 4.5], [1524, 1368, 3]]],
  bk: [[[1476, 1316, 4.6, 7, .1], [1479, 1329, 4, 5.4, -.2]], [[1330, 1462, 9, 4.6, .3], [1343, 1467, 7, 4.4, .1], [1354, 1466, 4.6, 3.4, 0]]],
  idea: ['The dry wash', 'The dead river left its sand. It runs down the inside of the whole bend, then crosses the fairway on a slant just where a long drive finishes.'],
  tees: { canyon: [1229, 1312, 34], mesa: [1228, 1342, null], sage: [1226, 1375, null], lizard: [1242, 1416, null] }, tips: [1217, 1296, 34.5],
  targets: [['Round the bend', [1346, 1432]], ['Past the wash', [1468, 1388]]], goGreen: 1 },
{ n: 4, name: 'The Window', par: 3, line: [[1538, 1275], [1652, 1156]], bold: null,
  fw: [[[1613, 1220, 8, 8], [1624, 1207, 11, 15], [1642, 1188, 10, 12]]],
  green: [[1650, 1158, 11, 10, -.6], [1661, 1150, 10, 8, -.6], [1656, 1169, 7, 6, 0]], gz: 33.2, gt: .02, gs: 0, ct: [['bowl', 4, .3, 8]],
  bk: [[[1632, 1168, 7, 5.4, -.8], [1640, 1159, 5.6, 5, -.6], [1629, 1176, 4.4, 3.6, -.8]]], deep: 2.1,
  idea: ['The one bunker', 'A single deep one short left of the green. Every pin is easy or hard by which side of it you are on.'],
  tees: { canyon: [1538, 1275, 35.5], mesa: [1549, 1257, null], sage: [1568, 1245, null], lizard: [1584, 1222, null] }, tips: [1525, 1289, 35.5], targets: [] },
{ n: 5, name: 'The Cut Bank', par: 4, line: [[1706, 1080], [1750, 866], [1893, 722]], bold: null,
  fw: [[[1737, 914, 10, 10], [1744, 893, 21, 17], [1750, 866, 31, 22], [1752, 838, 32, 23], [1747, 810, 25, 19], [1739, 790, 13, 13]], [[1872, 744, 8, 8], [1880, 736, 10, 9]]],
  green: [[1889, 730, 8, 7, .4], [1896, 719, 8, 8, .2], [1901, 706, 6.5, 9, 0]], gz: 6.2, gt: .025, gs: 0, ct: [['tier', 9, .35, 5]],
  ws: [[[1716, 936, 5], [1742, 929, 9], [1768, 908, 12], [1786, 878, 14], [1796, 842, 13], [1798, 806, 11], [1790, 774, 7]], [[1710, 924, 6], [1702, 898, 9], [1702, 872, 9], [1708, 846, 8], [1716, 820, 6]]],
  bk: [[[1877, 727, 3.8, 5.6, .5], [1883, 713, 4.4, 7, .3], [1890, 699, 3.6, 5.4, .2]]],
  idea: ['The great waste', 'The river dropped all its sand on the inside of this bend. The fairway is an island of grass in the middle of it.'],
  tees: { canyon: [1706, 1080, 37.5], mesa: [1712, 1022, null], sage: [1738, 994, null], lizard: [1698, 944, null] }, tips: [1702, 1101, 37.5],
  targets: [['The island', [1750, 868]], ['Short of the river', [1744, 808]]] },
{ n: 6, name: 'The Whaleback', par: 4, line: [[1743, 746.5], [1560, 777], [1436, 780]], bold: null,
  fw: [[[1674, 784, 8, 10], [1650, 782, 12, 17], [1618, 780, 19, 14], [1580, 777, 22, 19], [1548, 775, 14, 25], [1512, 774, 17, 13], [1482, 776, 10, 13], [1460, 778, 8, 9]]],
  green: [[1437, 780, 8, 7.5, 0], [1429, 786, 7, 6, .4], [1428, 775, 7, 6, -.3]], gz: 52.5, gt: .016, gs: 0, ct: [['spine', 0, .14, 6]], bk: [],
  idea: ['No sand', 'The ridge does the work. Only its spine holds a ball; everything else feeds off one side or the other.'],
  tees: { canyon: [1743, 746.5, null], mesa: [1724, 741, null], sage: [1702, 752, null], lizard: [1668, 748, null] }, tips: [1772, 742, null],
  targets: [['The crest', [1566, 777]], ['Short of the green', [1500, 775]]] },
{ n: 7, name: 'The Great Arch', par: 5, line: [[892, 822], [1006, 612], [928, 430], [914, 334]], bold: [[892, 822], [882, 604], [914, 334]],
  fw: [[[1016, 716, 9, 9], [1012, 692, 18, 18], [1006, 662, 24, 30], [1006, 630, 30, 30], [1009, 598, 25, 28], [1014, 568, 21, 18], [1018, 546, 11, 12]], [[884, 706, 9, 9], [886, 682, 16, 15], [884, 646, 15, 21], [882, 604, 22, 17], [876, 566, 16, 20], [868, 534, 11, 11]],
    [[906, 486, 9, 11], [918, 458, 18, 23], [930, 425, 28, 20], [927, 392, 19, 20], [921, 366, 13, 13]]],
  green: [[919, 346, 12, 10, 1.4], [910, 333, 13, 11, 1.2], [920, 319, 12, 10, .3], [907, 316, 9, 8, 0]], gz: 5.6, gt: .02, gs: .004, ct: [['tier', 4, .5, 5]],
  bk: [[[1000, 679, 6.6, 4.8, .9], [1004, 685, 3.6, 3, 0]], [[993, 661, 6, 5, .9]], [[985.5, 643, 7, 5, 1], [989, 649, 3.6, 3, 0]], [[979, 624, 6.4, 5.2, 1.1], [977, 616, 4, 3.4, 0]], [[938, 352, 3.8, 6, -.2], [941, 340, 4.2, 6, 0], [938, 328, 3.6, 4.6, .3]]],
  idea: ['The diagonal string', 'Four bunkers on a slant along the river side of the low fairway. Each one you carry takes yards off the next shot. The high side has none; its edge is the risk.'],
  tees: { canyon: [892, 822, 73], mesa: [915, 797, null], sage: [932, 772, null], lizard: [925, 744, null] }, tips: [884, 850, 74],
  targets: [['Over the river', [1010, 616]], ['The high side', [883, 606], 1], ['Under the arch', [926, 432]]] },
{ n: 8, name: 'The Kettle', par: 3, line: [[1168, 224], [1085, 138]], bold: null,
  fw: [[[1127, 179, 8, 8], [1115, 167, 13, 13], [1106, 158, 14, 14]]],
  green: [[1082, 134, 9, 8.5, .7], [1078, 146, 6, 5.5, .3], [1094, 130, 5.5, 6, .3]], gz: 55.8, gt: .02, gs: 0, ct: [['bowl', 0, .25, 8]],
  bk: [[[1093, 146, 5.4, 4.4, .75], [1098, 151, 4.4, 3.8, .75]]], deep: 1.7,
  idea: ['The mouth', 'A bunker bitten into the front of the green, which wraps round it. Miss it and the bowl feeds you in.'],
  tees: { canyon: [1168, 224, null], mesa: [1161, 214, 71.5], sage: [1146, 204, 67.6], lizard: [1134, 189, null] }, tips: [1184, 240, null], targets: [] },
{ n: 9, name: "World's End", par: 4, line: [[1037, 104], [838, 96], [757, 303]], bold: [[1037, 104], [812, 110], [757, 303]],
  fw: [[[946, 94, 10, 10], [915, 91, 17, 21], [880, 87, 28, 20], [848, 92, 23, 26], [818, 104, 22, 16], [800, 113, 14, 12]], [[789, 124, 9, 9], [775, 141, 13, 13], [757, 165, 17, 16], [746, 190, 19, 18], [745, 214, 17, 16], [748, 240, 11, 11], [752, 264, 9, 9]]],
  green: [[757, 304, 13, 11, 1.2], [747, 316, 12, 10, 0], [768, 315, 11, 10, .3]], gz: 71.5, gt: .024, gs: 0, ct: [['swale', 2, .3, 5]],
  bk: [[[862, 121, 9, 5.6, .1], [848, 125.5, 8, 5.4, -.2], [876, 117, 7.4, 4.6, .2], [856, 115, 5, 3.6, 0]], [[731, 308, 4, 7, .1], [730.5, 320, 4.6, 5.4, 0]]],
  idea: ['The cape of sand', 'One big bunker in the inside corner, on the rim. Carry it and the last shot is 40 yards shorter.'],
  tees: { canyon: [1037, 104, 75.5], mesa: [1012, 113, null], sage: [986, 118, null], lizard: [940, 64, null] }, tips: [1062, 82, 76],
  targets: [['Along the rim', [850, 92]], ['Over the cape', [814, 107], 1], ['The slide', [747, 194]]] },
];
const YD = .9144, SETS = ['canyon', 'mesa', 'sage', 'lizard'];
for (const h of H) {
  const L = h.line, a = L.at(-2), g = L.at(-1), l = D(a, g); h.gd = [(g[0] - a[0]) / l, (g[1] - a[1]) / l];
  const rest = L.slice(2).reduce((s, p, i) => s + D(p, L[i + 1]), 0), yd = t => Math.round((D(t, L[1]) + rest) / YD), aim = (h.bold || L)[1];
  h.yards = Object.fromEntries(SETS.map(k => [k, yd(h.tees[k])])); h.tipYards = yd(h.tips); h.yd = h.yards.canyon;
  h.teePts = h.tees; h.tees = [...SETS.map(k => [...h.tees[k].slice(0, 2), B(h.tees[k], L[1]), h.tees[k][2], k]), [...h.tips.slice(0, 2), B(h.tips, aim), h.tips[2], 'butte']];
  h.targets = h.targets.map(([name, at, bold]) => ({ name, at, ...(bold ? { bold: true } : {}) }));
  console.log(h.n, h.name.padEnd(15), h.par, Object.values(h.yards).join(' '), 'tips', h.tipYards);
}
console.log('par', H.reduce((s, h) => s + h.par, 0), 'yards', SETS.map(k => H.reduce((s, h) => s + h.yards[k], 0)).join(' '), 'tips', H.reduce((s, h) => s + h.tipYards, 0));
fs.writeFileSync('holes.json', JSON.stringify(H));
// walls of harder rock with a doorway: c = middle of the doorway, u = the way the wall runs
const F = [], fin = (c, u, half, open, t1, t2, w, top, base) => { const p = s => [c[0] + u[0] * s, c[1] + u[1] * s]; F.push({ c, u, half, open, w, top, base, walls: [[p(half + w * .6), p(half + t1), w], [p(-half - w * .6), p(-half - t2), w]] }); };
fin([1597, 1213.5], [.7234, .6904], 23, 44, 92, 26, 10, 98, 34);                                    // the Window
F.push({ bridge: 1, c: [966, 508], u: [.9966, -.082], half: 99, open: 51, w: 15, top: 70, base: 8, walls: [] });   // the Great Arch, rim to rim
fs.writeFileSync('fins.json', JSON.stringify(F));
