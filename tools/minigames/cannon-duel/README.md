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
