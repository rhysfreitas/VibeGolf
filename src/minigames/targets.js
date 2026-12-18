// The mini games' design targets: what a decent amateur should manage on each level, from the simulations each game
// was tuned with (docs/MINIGAMES.md). One data file read by the tuning report (tools/tuning/report.mjs) and printed
// into docs/MINIGAMES.md's "Design targets" table by tools/tuning/targets-doc.mjs (tests/play-data.test.mjs checks
// the table is current). Change a target here, then run `node tools/tuning/targets-doc.mjs --write`.
//
// metric: what the report measures against it, on fair swings
//   share-hit     the share of shots whose outcome is a hit (Shape It: a full shape threaded)
//   round-score   the average score of a finished round (Golf Bowling: a ten-frame game)
//   round-top     the share of finished rounds that reach the top rung (Wedge Ladder)
// A game with no target yet shows its results only.

export const TARGETS = {
  'shape-it': { metric: 'share-hit', label: 'Full shape threaded', levels: { beginner: 0.70, amateur: 0.45, pro: 0.30, tour: 0.15 },
    from: 'A decent amateur\'s simulated swing (start σ 3°, axis σ 6.5°) at the suggested club' },
  'golf-bowling': { metric: 'round-score', label: 'Average game', levels: { beginner: 136, amateur: 120, pro: 89, tour: 72 },
    from: 'The simulated amateur at the suggested club, hitting a draw' },
  'wedge-ladder': { metric: 'round-top', label: 'Reaches the top rung', levels: { amateur: 1 / 3 },
    from: 'Tuned so Amateur reaches the top about a third of the time; Beginner generous' },
  horse: null, 'carnival-booth': null, 'shooting-gallery': null, 'trouble-shooters': null, 'cannon-duel': null, 'carnival-derby': null, 'spot-claim': null, 'on-a-roll': null, 'tumble-tower': null, 'island-hopper': null, 'zombie-siege': null, zombies: null,
};
export const GAME_NAMES = { 'shape-it': 'Shape It', 'golf-bowling': 'Golf Bowling', 'wedge-ladder': 'Wedge Ladder', horse: 'Golf HORSE',
  'carnival-booth': 'Carnival Booth', 'shooting-gallery': 'Shooting Gallery', 'trouble-shooters': 'Trouble Shooters', 'cannon-duel': 'Cannon Duel', 'carnival-derby': 'Photo Finish', 'spot-claim': 'Spot Claim', 'tumble-tower': 'Tumble Tower', 'on-a-roll': 'On a Roll', 'island-hopper': 'Island Hopper', 'zombie-siege': 'Zombie Siege', zombies: 'Golf Zombies' };
export const MIN_FAIR = 30;   // under this many fair swings a game and level shows "not enough data yet"

// the table for docs/MINIGAMES.md
export function targetsTable() {
  const fmt = (m, v) => (m === 'round-score' ? String(Math.round(v)) : `${Math.round(v * 100)}%`);
  const rows = Object.entries(TARGETS).map(([id, t]) => (t
    ? `| ${GAME_NAMES[id]} | ${t.label} | ${['beginner', 'amateur', 'pro', 'tour'].map(l => (t.levels[l] !== undefined ? fmt(t.metric, t.levels[l]) : '–')).join(' | ')} | ${t.from} |`
    : `| ${GAME_NAMES[id]} | none yet | – | – | – | – | results only |`));
  return ['| Game | Target | Beginner | Amateur | Pro | Tour | From |', '|---|---|---|---|---|---|---|', ...rows].join('\n');
}
