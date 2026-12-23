# Shooting Gallery: design-round tools and references

From the design round of 11-12 December 2026 (project docs `claude/brief-shooting-gallery.md` and `claude/status-shooting-gallery.md`). Nothing here is loaded by the game.

- `refs/`: Rhys's six reference photos of Bass Pro Shops shooting galleries, for the art pass (the counter booth, layered sets, ledge stone with animals at different heights, gag props). Reference only: our scene is our own.
- `book2/`: the layout Rhys approved. `camp.cjs` holds the 48 targets (placed by view position `u`, `v` and a depth); `node camp.cjs` checks that none hides another and writes `camp.json`. `scene.html` is the three.js grey-box (booth, rock set pieces, targets); it reads `camp-data.js`. `shoot.mjs` renders it headlessly. `odds2.mjs` flies a simulated amateur at every target with the game's physics. `book2.py` lays out the PDF (cairocffi).
- `west/`: the Old West town, round 2 (12 December; round 1, a symmetric gulch, is in git history and `out/Shooting-Gallery-Old-West-book-1.pdf`): `west.cjs` (50 targets on a cliff-side mine to the left and open desert to the right; four are the ore carts that glide along the diagonal trestle, `moving`, `TRESTLE`), `west.html` (its grey-box, with the four-bay booth), `odds.mjs`, `book.py`. Render with `PAGE=west.html NODE_PATH=$(npm root -g) node shoot.mjs "tee,view=tee,1688,780" ...`, copy the PNGs to `out/west-greybox-*.png`, then `python3 book.py`.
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

## In the game now

**The scenes were redrawn on 22 December 2026 and are rendered by `bake/` (its README).** `west/emit-scene.mjs` would bring back the old 50 targets: don't run it. The rest of this page is the record of how the layouts were first made.

## Before that

Both approved grey-boxes are now the game's scenes, ported rather than redrawn (12 December 2026): the camp is `src/minigames/gallery/backwoods.js` + `src/minigames/scenes/backwoods-camp.js`; the Old West is `src/minigames/gallery/oldwest.js`, **generated** by `node west/emit-scene.mjs` from `west/west.cjs`, + `src/minigames/scenes/oldwest-town.js`. What they share is `src/minigames/scenes/gallery-scene.js`. Any later pass must look at least as good from the tee as `out/greybox-tee.png` and `out/west-greybox-tee.png`.
