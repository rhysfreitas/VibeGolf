# Shooting Gallery: design-round tools and references

From the design round of 11-12 December 2026 (project docs `claude/brief-shooting-gallery.md` and `claude/status-shooting-gallery.md`). Nothing here is loaded by the game.

- `refs/`: Rhys's six reference photos of Bass Pro Shops shooting galleries, for the art pass (the counter booth, layered sets, ledge stone with animals at different heights, gag props). Reference only: our scene is our own.
- `book2/`: the layout Rhys approved. `camp.cjs` holds the 48 targets (placed by view position `u`, `v` and a depth); `node camp.cjs` checks that none hides another and writes `camp.json`. `scene.html` is the three.js grey-box (booth, rock set pieces, targets); it reads `camp-data.js`. `shoot.mjs` renders it headlessly. `odds2.mjs` flies a simulated amateur at every target with the game's physics. `book2.py` lays out the PDF (cairocffi).
- `west/`: the Old West town, round 1 (12 December): `west.cjs` (52 targets, three of them the ore carts that glide along the trestle, `moving`), `west.html` (its grey-box, with the four-bay booth), `odds.mjs`, `book.py`. Render with `PAGE=west.html NODE_PATH=$(npm root -g) node shoot.mjs "tee,view=tee,1688,780" ...`, copy the PNGs to `out/west-greybox-*.png`, then `python3 book.py`.
- `book1/`: the first, rejected layout (seven flat tiers from a 22 m deck), kept for its hit-odds method and the Tin Gallery comparison (`odds.mjs`).
- `out/`: the two concept books and the four grey-box renders.

Rebuild book 2 from `book2/`:

```
node camp.cjs
node -e "const c=require('./camp.cjs');require('fs').writeFileSync('camp-data.js','window.CAMP='+JSON.stringify(c)+';')"
NODE_PATH=$(npm root -g) node shoot.mjs "tee,view=tee,1688,780" "teenum,view=tee&num=1,1688,780" "over,view=over,1400,800" "aerial,view=aerial,1400,800"
node odds2.mjs
python3 book2.py
```

`shoot.mjs` writes its PNGs beside itself; copy them to `out/` under the `greybox-*` names before running `book2.py`. Views: `tee` (add `num=1` for numbers, `fov`, `pitch`, `yaw`), `over`, `aerial`.
