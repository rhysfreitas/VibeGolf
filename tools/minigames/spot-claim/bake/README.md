# Spot Claim's three places, rendered once

Redrawn on 22 December 2026 (Rhys: "I like the ideas behind the scenes but lets make them better"; he saw a look test of
all three first and picked: build all three, replace today's). Spot Claim's camera never moves, so each place is modelled
and lit here in as much detail as it needs and shown in the game as a picture with depth. It is Shape It's method
(`tools/minigames/shape-it/bake/`, whose `bl.py` this uses, with `ts.py` from `tools/trouble/bake/`) with one more idea:
**the board is rendered in every state the game can put it in**, and the game picks each of its nine cells.

**The cause of each place, which everything in it follows from:**

- **The Game Table** (`table.py`, `table_games.py`): a wet afternoon, a games night left half finished, and the cat has
  walked across the lot of it. About x250: 1 m here is 4 mm of table.
- **The Tournament Grounds** (`tourney.py`, `tourney_castle.py`, `tourney_field.py`): the king's road comes to a river.
  The castle holds the crossing from the scarp the river cut, the town grew on the road, the tournament is on the meadow.
- **The Lost Chessboard** (`chess.py`, `chess_court.py`; the court is Rhys's idea): the ground under a giants' court was
  hollow and fell in, and rivers have been falling in after it since.

The board, its spots, the tees and the distances are the rules' own (`src/minigames/spot-logic.js`): `SPOT`, `PITCH`,
`MID`, `BY`, `SIDES` in `sc.py`. Change one there and this has to be baked again.

## The pictures (`assets/plates/spot_*`)

| | what |
|---|---|
| `spot_<place>_<eye>.webp`, `_z.png` | the place, nobody's board in it, and its depth. In the depth's B: 1 a fall, 11 cloth, 12 a rainy window, 13 people, 14 the cat's tail, 15 water |
| `spot_<place>_f_<side>_<eye>` | the nine cells for each owner (nobody at the bottom, then players 1 to 4) at one level's spot size, with everything that stands in front of them, the shade and the shine |
| `spot_<place>_tops_<eye>` | the pegs (four colours) or the pavilions (canvas, then four colours), one tile a spot; `spot_<place>.json` says where |
| `spot_chess_ray_<eye>` | the sun's shafts, added live so they breathe |

Two eyes: `wide` is the page's stance, wide enough for any phone, `screen` the projector's. They are `scam` in `sc.py` and
`SPOT_EYES` in `src/minigames/scenes/spot-plates.js`: change them together, and with `STANCE` in `spot-claim.js`. Only the
first tee is baked. Friends online in real time (not built) would sit at the other three and need their own pictures.

## Running it

`python3 get.py` fetches the scans (models, stone, cloth, boards, skies: all CC0 from Poly Haven, polyhaven.com), then
`sh build.sh` (or `sh build.sh table`). A bake skips what is already in `out/`; `again` does it over, and
`python3 table.py bake wide tops` does one eye and one kind (`plate`, `flats`, `tops`). For a quick look:
`python3 table.py look NAME .35 16 [screen]` writes `out/NAME.png` (before the haze, the glow and the soft room, which
`pack.py` adds). `tex/`, `lib/` and `out/` aren't in the repo. Needs bpy 5, scipy, cairocffi, OpenEXR, opencv.

**Traps:** building the grounds and the court takes about four minutes before the first ray, so change several things at
once. What stands on a spot is there but unseen while the cells are rendered, so its shade and reflection are in them; a
peg is smaller on the two small spot sizes (`PEGK`, and `tops` in `spot-table.js`: change them together).
