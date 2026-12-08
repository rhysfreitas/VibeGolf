// The full bag, shared by the range and the course: the simulated shot's defaults.
// Driver to pitching wedge are TrackMan PGA Tour averages (ball speed mph, launch deg, spin rpm); the gap, sand
// and lob wedges are full swings gapped about 16 yd below the pitching wedge (TrackMan gives no tour averages for them).
export const CLUBS = [
  { id: 'DR', name: 'Driver',  Speed: 167, VLA: 10.9, TotalSpin: 2686, tee: true },
  { id: '3W', name: '3 wood',  Speed: 158, VLA: 9.2,  TotalSpin: 3655, tee: true },
  { id: '5W', name: '5 wood',  Speed: 152, VLA: 9.4,  TotalSpin: 4350, tee: true },
  { id: 'HY', name: 'Hybrid',  Speed: 146, VLA: 10.2, TotalSpin: 4437 },
  { id: '4i', name: '4 iron',  Speed: 137, VLA: 11.0, TotalSpin: 4836 },
  { id: '5i', name: '5 iron',  Speed: 132, VLA: 12.1, TotalSpin: 5361 },
  { id: '6i', name: '6 iron',  Speed: 127, VLA: 14.1, TotalSpin: 6231 },
  { id: '7i', name: '7 iron',  Speed: 120, VLA: 16.3, TotalSpin: 7097 },
  { id: '8i', name: '8 iron',  Speed: 115, VLA: 18.1, TotalSpin: 7998 },
  { id: '9i', name: '9 iron',  Speed: 109, VLA: 20.4, TotalSpin: 8647 },
  { id: 'PW', name: 'Pitching wedge', Speed: 102, VLA: 24.2, TotalSpin: 9304 },
  { id: 'GW', name: 'Gap wedge',  Speed: 94, VLA: 26.5, TotalSpin: 9450 },
  { id: 'SW', name: 'Sand wedge', Speed: 84, VLA: 29.5, TotalSpin: 9700 },
  { id: 'LW', name: 'Lob wedge',  Speed: 74, VLA: 33,   TotalSpin: 9900 },
];
export const clubIndex = id => CLUBS.findIndex(c => c.id === id);
