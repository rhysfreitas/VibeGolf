# Greens and the sand beside them

`greens.py` draws a green and its sand from a short design: the outline, bunkers placed by bearing and gap, how the green tilts, its
one main idea (a step, ridge, trough, bowl or crown) and where the flags go. Each land-first course keeps its designs in a
`greens.json` beside its own land script, a hole at a time, in the frame of the approach shot (metres, x right, y away from the
player), and its `land.py` cuts them in. So no two greens share a surface unless somebody writes it twice.

It came from the greens and bunkers audit of 22 December 2026 (`docs/COURSE-DESIGN.md`, "Greens and their sand, against real
courses"): on five courses every green had been given one formula's surface. The fields are described at the top of `greens.py`.

To change a green: edit its line in `greens.json`, rebuild the course (its README), then its tests, `flyover.mjs --write`, the tile and
the background.
