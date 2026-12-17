# Spot Claim: the concept tools

The two grey-box books Rhys approved before the game was built (`claude/status-spot-claim.md` in the project).

- `scene.html` (book 1: one high tee, a board tipped 20%; replaced) and `scene2.html` (book 2: a level board, a raised tee on each
  of its four sides; the one that was built): `?scene=table|tourney|chess&view=tee|over|aerial&seat=0..3&h=<tee height, m>`.
- `shoot.mjs` renders them headlessly: `SCENE=scene2.html NODE_PATH=... node shoot.mjs "name,scene=chess&view=tee,1688,780"`.
- `odds.mjs` (flat) and `odds-drop.mjs` (`DROP=25`): hit odds by row and level with the game's physics and `amateurMiss`, then
  20,000 games by two simple players. They write `odds.json` / `odds-25.json`, which the books read.
- `book.py`, `book2.py`: the books (white landscape pages), in `out/`.

The game itself: `src/minigames/spot-logic.js` (rules), `spot-claim.js` (page), `scenes/spot-*.js`. Check it with
`node tools/spot/check.mjs [--scenes=] [--sizes=] [--views=play,clean,wide,seats] [--play]`.
