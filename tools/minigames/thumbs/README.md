# Cartoon thumbnails for the mini games

Concept drawings for the Mini games menu tiles (Rhys, 15 December 2026: games now have several scenes, so a render of one scene no longer describes the game; he wants a stylised cartoon drawing of each game, reviewed on paper before anything goes in the game).

- `art.py` draws each game as a 640x360 SVG (flat colour, one navy outline, the golf ball and its dotted flight in every picture): `python3 art.py out`.
- `build.py` makes the printable review paper (white landscape pages: the set, the set at menu size against today's tiles, a page a game, questions): `python3 build.py` → `out/minigame-thumbnails-cartoon-r1.pdf`. Needs `google-chrome` and `rsvg-convert`.

**Round 1 is a proposal only.** `games.html` and `assets/thumb-*.jpg` are unchanged. Don't wire these in until Rhys has answered the paper.

## Round 2: key art (15 December 2026)

Rhys on round 1: not what he meant. His reference was painted gaming thumbnails (a hero in the foreground, the action behind): "theme agnostic and just capture the essence of the game". His picks: richer vector drawings (not an image generator, not staged renders), the game's own star in the foreground, no lettering.

- `art2.py` draws the twelve again that way (`python3 art2.py out2`): one picture a game with no scene props, a tilted frame, cel shadows and rim light (`sh`), glows, comet trails (`comet`), sparks, a vignette.
- `build2.py` makes the paper → `out2/minigame-thumbnails-keyart-r2.pdf`.

Still a proposal: nothing in the game uses these.

## Round 3: toy 3D look test (15 December 2026)

Rhys on round 2, with a casual mini-golf game's icon as reference (glossy toy 3D, bright, one simple action): "definitely more the style that I had envisioned"; each picture is the game's essence said plainly (two cannons shooting at each other, a ball exploding some zombies, a ball curving through some gates).

- `toy/scene.html` builds a small toy diorama per game in three.js (the repo's r147; glossy clearcoat materials, an environment made in the page, soft shadows, a dimpled ball, tapering swooshes, a toy blast, grass, clouds, low-poly trees, daisies): `?s=cannon|zombies|shape`.
- `sh toy/render.sh [names]` renders them to `toy/out/` with headless Chrome on software WebGL (a few seconds each).

- `toy/post.py` finishes each render (run by `render.sh`): a blur away from the subject from the depth pass (`?depth=1`), a little bloom and colour, and the game's name as a chunky logo (Lilita One, OFL; from npm's `@fontsource/lilita-one`, converted to TTF into `~/.fonts`, so the tool needs it installed). → `toy/out/<name>-final.jpg`.

Rhys on the look test: right style, polish first; framed closer like his reference; the name as a chunky 3D logo in the picture, **and the names under the tiles on `games.html` go** (the picture carries the name). Rhys on the polished three: "This looks amazing!"; Zombie Siege and Carnival Booth are being retired, so they get no picture; build the rest. **All ten are drawn** (`?s=cannon|zombies|shape|island|horse|gallery|trouble|derby|ladder|bowling`); `python3 build3.py` makes the paper (`toy/out/minigame-thumbnails-toy-r3.pdf`). `render.sh` leaves the raw and depth PNGs in `toy/out/` (not committed; only the finished JPEGs are). The vector rounds (`art.py`, `art2.py`) are superseded.


## The home card and calmer colours (15 December 2026)

Rhys asked for the home screen's Mini games card to be one picture in the same style that suggests several games, and for the colours of all the pictures to come down a little to match the menus. `scene.html?s=home` is that picture (a cannon firing a ball through a Shape It gate past a zombie, a target and bowling pins, under a dusk sky; 1400x900, no logo; `sh toy/render.sh home`), and `post.py` now grades every tile with `SAT` .92 (was 1.16) and `DIM` (a touch darker), the logos a little calmer too. `install.py` writes the card from `toy/out/home-final.jpg`.


## Less cartoony (15 December 2026, evening)

Rhys: happy with the set but "a little bit too cartoony and a little too bright"; he liked a more realistic Cannon Duel trial and asked for every picture the same way, the zombies included. `REAL` in `toy/scene.html` (default; `?toy=1` is the first look) changes the shared pieces, so every scene follows: `toy()` deepens colours and takes most of the plastic gloss off (`tone`), `day()` is a late-afternoon sky with softer light, the grass is a natural green, trees are `oakTree`, swooshes are fainter, `blast()` is `blastReal` (fire inside dark smoke, earth thrown up), `ticks()` is `dust` (pale puffs, no rays), daisies are half size. Its own pieces: `cannonReal` (iron or bronze, brass bands, grained oak, spoked wheels) with `smoke` at the muzzle, `zombieReal` (real proportions, grey-green skin, dull clothes). `toy/post.py` grades with a little more contrast and warmth and calms the logos (`REAL`; `--toy` for the first look). Known weak spots: the zombies are still simple jointed figures, the fireball is flat colour, the gopher has lost most of its face.
