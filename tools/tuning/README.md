# Tuning tools (play data)

Real R10 play is captured in the session record (the project's `claude/brief-play-data.md`; CLAUDE.md "Play data") and
reviewed when Rhys asks. Output goes to `tools/tuning/out/` (ignored by git).

| Tool | What it does | Time |
|---|---|---|
| `node tools/tuning/report.mjs <export.json ...> [--sim] [--builds[=200]] [--out=dir]` | The numbers for a review from My game › Sessions › Export all files (or the file sink's play-data file): per mini game, level and tuning version, results on fair swings against `src/minigames/targets.js`, miss reasons and miss plots, each game's own breakdown, feel ratings, per player and guests apart ("not enough data yet" under 30 fair swings); per course and hole, score against par, the landing map (rest spots in the hole's plan metres), hazards found per fair shot, club suggested against used. `--builds` maps build fingerprints back to commits. Writes `report.json` and `report.md` | seconds |
| `VIBEGOLF_REVIEW_KEY=<key> node tools/tuning/pull.mjs [--after=YYYY-MM-DD]` | Pulls every record from the server (or those changed since a date) into `out/server.json` for `report.mjs`. Needs the owner's review key and a network that reaches the Supabase project; otherwise read the table through the Supabase connector or the dashboard | seconds |
| `node tools/tuning/targets-doc.mjs [--write]` | Prints the design targets into docs/MINIGAMES.md (the test fails until it's current) | instant |
| `node tools/tuning/check.mjs [game ...] [--shots=40]` | A headless round of each mini game with simulated swings (`?recsim=1`), a tap on the feel row, the export saved as `check-<game>.json`, the end screen at 844×390 and 667×375, and any field left undefined | 30 s to 5 min a game |
| `node tools/tuning/course-check.mjs [course] [--leave]` | A whole round of a course on auto-aim with simulated swings, the export saved; `--leave` leaves after two holes to see the round written as left mid-round | about 3 min |

A review: pull the server's records (or take Rhys's export), run `report.mjs` on them, then publish a page in the approved layout (https://claude.ai/artifact/A5sebxDJneEb5j4A6d5hso: design target against result, miss plots, and changes for him to pick from). No tuning number changes without his pick; a course change that moves a hole's geometry is shown and agreed first. A tuning change bumps the game's `TUNE_V` (its logic file) or the course's number in `src/telemetry/tunes.js`.
