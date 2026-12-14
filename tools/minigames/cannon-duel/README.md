# Cannon Duel: concept tools

A pace-based duel mini game (real time, online or against the computer): two hill forts across a valley, your ball is the cannonball, knock down their fort and then their cannon. Rhys's picks are in the project's `claude/status-cannon-duel.md`. Nothing here is in the game.

```
node odds.mjs 2000          # hit odds and duel lengths (physics.js, amateurMiss) → odds.json; about 7 minutes
node geom.mjs               # the ground for the drawn plan and profile → geom.json
NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "tee;view=tee;1688;780" \
  "late;view=tee&down=wb,gate,eb,wt,et,keep&mine=1;1688;780" "mid;view=tee&down=gate,wt,eb&mine=1;1688;780" \
  "over;view=over;1400;800" "fort;view=fort;1400;740"      # out/<name>.png and .json (where the pieces are in the picture)
python3 book.py             # out/Cannon-Duel-hill-forts-grey-box-book-1.pdf (needs cairocffi)
```

- `fort.js`: the scene's data, read by the page and by Node: the ground (`ground(x, z)`: your hill, the valley and river, their terraced hill, the far slope), their fort's seven pieces (`PIECES`: x, yards out, width, height, depth; Amateur sizes), the level scales and the tee camera. Metres, the ball at the origin, -z downrange.
- `scene.html`: the dressed grey-box (three.js r147 from `vendor/`). `?view=tee|over|fort|side`, `&down=` their pieces already down, `&mine=1` your west tower hit, `&s=` the piece scale.
- `odds.mjs`: each piece is a box; a flight knocks down the first standing piece it enters; the cannon counts once the six are down. Each level flies its own scatter at its own sizes, aiming each swing at whatever gives the best chance of hitting something.

## The pirate bay and the space battleships (14 December 2026)

Two more scenes on the same Classic rules, each with one twist: the swell (their galleon rides up and down and rolls) and drifting asteroids (a shot that meets one is stopped).

```
node odds2.mjs pirate 2000 ; node odds2.mjs space 2000     # → odds-pirate.json, odds-space.json; about 7 minutes each
SCENE=pirate.html NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "p-tee;view=tee;1688;780" "p-mid;view=tee&down=fore,waist,stern&mine=1&heave=-3;1266;585" \
  "p-late;view=tee&down=bow,fore,waist,main,mizzen,stern&mine=1;1266;585" "p-over;view=over;1400;800" "p-fort;view=fort;1400;740"
SCENE=space.html NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "s-tee;view=tee&t=70;1688;780" "s-mid;view=tee&down=turret,hangar,engines&mine=1&t=38;1266;585" \
  "s-late;view=tee&down=prow,turret,hangar,bridge,mast,engines&mine=1&t=95;1266;585" "s-over;view=over&t=70;1400;800" "s-fort;view=fort&t=95;1400;740"
python3 book2.py pirate ; python3 book2.py space           # out/Cannon-Duel-<scene>-grey-box-book-1.pdf
```

- `ships.js`: both scenes' data in `fort.js`'s shape (`SCENES.pirate`, `SCENES.space`): the seven pieces, the hull's ends, and the twist (`swell` { A metres, T seconds, roll, masts }, `heave(t)`, `sway(t)`; `rocks` [metres out, height, radius, speed, start], `lane`, `rockX(i, t)`).
- `kit.js`: what the two scene pages share (renderer, shapes, cannon, shots, the views and the labels). `pirate.html` (`&heave=` lifts their ship), `space.html` (`&t=` places the asteroids).
- `odds2.mjs`: `odds.mjs` for a scene, flown once and read three ways: level (no twist); the swell, the ship lifted by a random point of its cycle while you aim at where it sits level; the asteroids, both swinging without looking and looking first (the best target whose line is clear, else a wait).
- `book2.py pirate|space`: the five-page book, with the corner map drawn.

Space battleships, book 2 (14 December 2026, Rhys: "a little more futuristic/detailed", with pictures of long, dark, heavily detailed battleships as the feel): `space.html` draws their ship with `detailer` (one instanced mesh of plates and blocks and one of lights a ship) and `dressHull` (plating, hatches, window lights, keel fins), stepped upper decks, side galleries, deckhouses, a stacked bridge tower, a braced sensor mast and a long prow blade. The pieces' boxes, and so the odds, are unchanged. `python3 book2.py space 2` writes book 2.
