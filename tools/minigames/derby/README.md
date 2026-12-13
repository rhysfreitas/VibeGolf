# Carnival Derby: concept tools

A pace-based race mini game (online or against the computer), Rhys's picks in the project's `claude/status-carnival-derby.md`. Nothing here is in the game.

```
node odds.mjs --json | grep JSON | sed 's/^JSON//' > odds.json     # ring odds and race lengths (physics.js, amateurMiss)
NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "tee,view=tee,1688,780" "over,view=over,1400,800" "aerial,view=aerial,1400,800" "room,view=room,1400,800"
# move the PNGs to out/derby-greybox-<view>.png, then
python3 book.py            # out/Carnival-Derby-grey-box-book-1.pdf (needs cairocffi)
```

`scene.html` is the grey-box (three.js r147 from `vendor/`): metres, the ball at the origin, you in bay 2 of 4.

## The Clown scene (13 December 2026)

```
node clown-odds.mjs --json | grep JSON | sed 's/^JSON//' > clown-odds.json
SCENE=clown.html NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "c-tee,view=tee,1688,780" "c-over,view=over,1400,800"
# move the PNGs to out/clown-greybox-<view>.png, then
python3 clown-book.py      # out/Carnival-Derby-Clown-grey-box-book-1.pdf
```
