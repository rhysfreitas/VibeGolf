// The putting course's 18 cups and its three routings (claude/brief-putting-course.md; plan book round 1, approved by
// Rhys on 2 December 2026). Pure data, shared by the game (putting-course.html) and the design tools
// (tools/putting-course/). Campus coordinates (x east, z south: -z is downrange). A cup is where the hole is cut
// (3% or less round it); a routing is a list of holes, each a start marker and a cup, par 2 each.
//   CUPS[n] = { at: [x, z], name }      the 18 cups, numbered as the full 18 plays them
//   ROUTINGS.full / quick / long         [{ cup: n, start: [x, z], story }]
// Rhys's picks: layout C (Peaks and Troughs), the bar's top raised to 8 m/s on this course only.
export const LAYOUT = 'peaks';
export const PAR = 2;
export const VMAX = 8;                           // m/s at 100% on the putting course's bar (the drills green keeps 6)
export const STIMP = { lo: 8, hi: 10, design: 9 };

export const CUPS = {
  1: { at: [-106, 38], name: 'First Step' },
  2: { at: [-108.5, 16.5], name: 'The Table' },
  3: { at: [-104.5, -5.5], name: 'Double Plateau' },
  4: { at: [-113, -30.5], name: 'Off the Top' },
  5: { at: [-96.5, -49.5], name: 'The Shoulder' },
  6: { at: [-119, -46], name: 'Burnside' },
  7: { at: [-129, -25], name: 'Round the Arm' },
  8: { at: [-179, -52], name: 'The Dell' },
  9: { at: [-196.5, -30], name: 'West Wind' },
  10: { at: [-184, 25], name: 'Biarritz' },
  11: { at: [-160, 23], name: 'The Long Meadow' },
  12: { at: [-159, 3], name: 'Round the Tip' },
  13: { at: [-146, -3], name: 'The Punchbowl' },
  14: { at: [-133, -8.5], name: 'Rim Shot' },
  15: { at: [-120, 0], name: 'The Basin\u2019s Edge' },
  16: { at: [-145.5, 17.5], name: 'Below the Bowl' },
  17: { at: [-128, 12], name: 'The Hollow' },
  18: { at: [-118.5, 36.5], name: 'Home' },
};

export const ROUTINGS = {
  full: [
    { cup: 1, start: [-100, 37], story: 'A short, gentle opener along the low south side.' },
    { cup: 2, start: [-112.5, 35], story: 'Up the face onto the first plateau; leave it short and it comes back.' },
    { cup: 3, start: [-109, 22], story: 'The double plateau: off one top, across the dip and up onto the other.' },
    { cup: 4, start: [-101, -8], story: 'Down off the north plateau, the slope taking it on toward the burn.' },
    { cup: 5, start: [-108, -34], story: 'Over the shoulder of the north-east mound, a double breaker.' },
    { cup: 6, start: [-110, -51], story: 'Along the burn side, the ground leaning toward the water.' },
    { cup: 7, start: [-125.5, -44], story: 'Round the end of the crescent\u2019s low arm and down its inside.' },
    { cup: 8, start: [-161, -55], story: 'Down the burn side into the dell.' },
    { cup: 9, start: [-192, -44], story: 'Off the top of the north-west mound, falling to the west edge.' },
    { cup: 10, start: [-185, 39.5], story: 'The Biarritz: down through the swale and up the other side.' },
    { cup: 11, start: [-170.5, 28.5], story: 'A short one across the meadow.' },
    { cup: 12, start: [-177, 13.5], story: 'Round the crescent\u2019s south tip into the basin.' },
    { cup: 13, start: [-166, -3.5], story: 'Into the punchbowl from inside the crescent: pace it or it runs through.' },
    { cup: 14, start: [-148, -1], story: 'Up out of the bowl to a cup on its east rim.' },
    { cup: 15, start: [-133, -1], story: 'Along the basin\u2019s east edge, falling away to the right.' },
    { cup: 16, start: [-127.5, 28], story: 'Across the slope that falls away below the bowl\u2019s shelf.' },
    { cup: 17, start: [-140, 27], story: 'From the south mound past the hollow to the basin\u2019s edge.' },
    { cup: 18, start: [-138, 32.5], story: 'Home along the south side, the hollow pulling it left.' },
  ],
  quick: [
    { cup: 2, start: [-106, 9], story: 'Up onto the Table from the dip between the plateaus.' },
    { cup: 3, start: [-113.5, -16], story: 'Onto the north plateau from the west, up its bank.' },
    { cup: 15, start: [-109.5, -4], story: 'Off the north plateau, down to the basin\u2019s edge.' },
    { cup: 14, start: [-126, 3.5], story: 'Along the bowl\u2019s east rim, the bowl waiting on the left.' },
    { cup: 13, start: [-143.5, 11], story: 'Down the punchbowl\u2019s south face.' },
    { cup: 17, start: [-133, -1], story: 'From the bowl\u2019s east shelf, down across the basin to the hollow.' },
    { cup: 16, start: [-138.5, 9], story: 'Across the bowl\u2019s south shelf, gently up.' },
    { cup: 18, start: [-114.5, 26], story: 'Down from below the Table to the low south side.' },
    { cup: 1, start: [-108.5, 24], story: 'Down the Table\u2019s south face to finish by the terrace.' },
  ],
  long: [
    { cup: 1, start: [-113, 18.5], story: 'From below the Table\u2019s west face, down to the south side.' },
    { cup: 2, start: [-129.5, 16.5], story: 'Up from the basin onto the Table, the long way.' },
    { cup: 3, start: [-104.5, -30.5], story: 'From the north-east flats up onto the north plateau.' },
    { cup: 4, start: [-129, -17], story: 'From inside the crescent\u2019s arm, out across the north-east flats.' },
    { cup: 5, start: [-117, -53], story: 'Along the burn to the north-east corner.' },
    { cup: 6, start: [-142.5, -37.5], story: 'Off the crescent\u2019s skyline and down to the burn side.' },
    { cup: 7, start: [-124.5, -0.5], story: 'From the basin\u2019s east edge, up the inside of the arm.' },
    { cup: 8, start: [-191.5, -30.5], story: 'From the west edge across the rolls to the dell.' },
    { cup: 9, start: [-196.5, -9], story: 'Down the outside of the crescent, its bank on the right.' },
    { cup: 10, start: [-194.5, 7], story: 'From the crescent\u2019s outside, down through the swale.' },
    { cup: 11, start: [-140.5, 30], story: 'From the south mound across the whole meadow.' },
    { cup: 12, start: [-148.5, 21], story: 'From below the bowl round to the crescent\u2019s tip.' },
    { cup: 13, start: [-126.5, 4], story: 'Into the punchbowl from the east, over its shelf.' },
    { cup: 14, start: [-108.5, -4], story: 'Off the north plateau, across the basin to the bowl\u2019s rim.' },
    { cup: 15, start: [-125, -28.5], story: 'From the north-east flats, up the long slope to the basin\u2019s edge.' },
    { cup: 16, start: [-161.5, 36.5], story: 'From the south mound across the meadow to below the bowl.' },
    { cup: 17, start: [-112, 25.5], story: 'From the Table\u2019s foot, down across the hollow.' },
    { cup: 18, start: [-102.5, 23], story: 'Off the Table\u2019s east end, home to the low south side.' },
  ],
};
