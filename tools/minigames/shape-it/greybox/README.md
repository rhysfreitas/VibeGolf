# Shape It: the approved grey-box for Cloud Fiesta and The Fountains

The 3D blockouts Rhys approved on 15 December 2026 ("Good to brief" for both, book 2). They are the reference for the two scenes built in `src/minigames/scenes/cloud-fiesta.js` and `fountains.js`: **keep each scene at least as close to these as the book's tee renders in `out/`** (layout, what a gate and a ring are made of, where the map sits, what the tee is).

His picks, which the pictures show (the project's `claude/status-shape-it-scenes.md` and `claude/brief-shape-it-scenes.md`):

- Look only: the same game as the Launch Bay.
- **Cloud Fiesta:** its own cloudscape (not the Aerie's islands); you hit from a wooden deck slung under one giant balloon; a gate is a rope of pennants between two balloons with a weighted streamer each side; a ring is a hoop under one balloon; the blimp top right carries the map on its side screen; a biplane flies your line in smoke on a full shape.
- **The Fountains:** a gate is two vertical streams of water, nothing across the top; a hoop is all water (one jet climbs to its foot and fans out round it), its perfect centre a small inner hoop lit gold; no line of jets drawing the shape on the lake; the map is a lit show board top right; the lake fires on a full shape.

## Files

| File | What it is |
|---|---|
| `clouds.html`, `fountains.html` | The two scenes: plain three.js r147 pages (the repo's vendored copy), metres, ball at the origin, −z downrange. All the layout numbers are in them. |
| `lib.js` | Shared helpers: shapes, the map texture (`mapTexture`), the views, the one-frame render. |
| `flights.mjs` → `flights.js` | The game's own gates and rings for five shapes (`buildRings` in `src/minigames/shape-it-logic.js` on `simulate`), so the grey-box flies what the game flies. Re-run after a rules change: `node flights.mjs > flights.js`. |
| `shoot.mjs` | Renders views headlessly (the Derby book's tool). |
| `book.py` | Builds the printable book from the renders in `out/` (cairocffi, white pages). |
| `compare.mjs` | Renders the built scenes (`src/minigames/scenes/cloud-fiesta.js`, `fountains.js`) through this grey-box's cameras and shapes, to `out/built-<scene>-<view>.png`, for a view-for-view check. Views: `tee-gate`, `tee-ring`, `over-gate`, and `game-gate`/`game-ring` (the game's own camera). |
| `out/` | Book 2 as Rhys saw it, and its ten renders. |

## Rendering

Note: the `tee` view here is 7 m behind the ball and 2.2 m up with a 54° lens; the game's camera is 3.2 m back and 1.55 m up (`src/stance.js`), so in play less shows above and at the sides.


```
cd tools/minigames/shape-it/greybox
SCENE=clouds.html    NODE_PATH=<where playwright is> node shoot.mjs "out/c-tee-gate,view=tee&mode=gate,1688,780"
SCENE=fountains.html NODE_PATH=<where playwright is> node shoot.mjs "out/f-tee-ring,view=tee&mode=ring,1688,780"
```

`shoot.mjs` writes PNGs; `book.py` reads the JPEGs in `out/` (convert, or change the names in it). The ten renders kept in `out/` are JPEGs.

Query: `view` = `tee` (the game's stance: camera 7 m behind and 2.2 m up, 54° lens, the size of a phone held sideways), `over`, `side` and `pay` (clouds), `top` (fountains); `mode` = `gate` (Amateur, a 7 iron draw) or `ring` (Pro, a 7 iron fade); `shape` = any key in `flights.js`; `state=full` shows a full shape's payoff.

The views in the book: clouds `tee`+`gate`, `tee`+`ring`, `pay`+`gate`+`state=full`, `over`+`gate`, `side`+`ring`; fountains `tee`+`gate`, `tee`+`ring`, `tee`+`gate`+`state=full`, `tee`+`ring`+`state=full`, `over`+`gate`.

## Not in the final picks

`fountains.html` has only the water gates and hoops. Book 1's lit frames, the arch over a water gate and the line of blue jets on the lake were dropped by Rhys and are not here.
