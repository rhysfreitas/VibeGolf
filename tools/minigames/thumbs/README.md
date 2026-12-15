# Cartoon thumbnails for the mini games

Concept drawings for the Mini games menu tiles (Rhys, 15 December 2026: games now have several scenes, so a render of one scene no longer describes the game; he wants a stylised cartoon drawing of each game, reviewed on paper before anything goes in the game).

- `art.py` draws each game as a 640x360 SVG (flat colour, one navy outline, the golf ball and its dotted flight in every picture): `python3 art.py out`.
- `build.py` makes the printable review paper (white landscape pages: the set, the set at menu size against today's tiles, a page a game, questions): `python3 build.py` → `out/minigame-thumbnails-cartoon-r1.pdf`. Needs `google-chrome` and `rsvg-convert`.

**Round 1 is a proposal only.** `games.html` and `assets/thumb-*.jpg` are unchanged. Don't wire these in until Rhys has answered the paper.
