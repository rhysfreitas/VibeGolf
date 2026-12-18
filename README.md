# VibeGolf

A golf simulator, vibe-coded with Claude, for the **Garmin Approach R10**, built as a plain web app with no build step. You can play it in a browser, install it to a PC or phone home screen, and host it on GitHub Pages.

![The Practice Ground at dusk](assets/bg/practice.jpg)

| Mode | What it is |
|---|---|
| **Practice Ground** | A floodlit tour campus in the afterglow of a sunset, with a city skyline against the glow past the range, target greens with bunkers that flash when you land on them, range balls in the landing areas, the ball picker crawling across the far end, lit distance boards and a big screen that shows your last shot. Its own page offers each mode at its own station. **Range** (the main tee line): stacked shot tracers, a dispersion plot, club gapping, adjustable conditions, and lift/drag trims to match the flight model to your R10. Your bay is a tilting tee: set a slope and a lie and the deck tilts, a turf carousel turns sand, rough or native ground into the window under the ball, and the next ball rises out of it; fan towers down both sides turn into the wind you set, and a streamer by the tee shows it. The shot plays the lie and the air as on the courses, and a faint dashed tracer shows the same strike from a flat fairway lie in still air, with the difference in the readout. **Coaching** (in the Swing Lab, a glass studio with capture cameras and a pressure mat; the coach's target window stands downrange as two lit poles): the coach reads your shots in fours, names the one fault worth fixing, shows it on a 3D golfer next to the goal swing with two or three likely causes, gives you a cue, and checks your progress after 8 shots. **Learn a skill** (Coaching opens on the choice): nine lessons (shape it, compress your irons, hit up on the driver, flight it high or low, start it on your line, find the centre, wedge distance control, tighten your pattern, add speed), each shown on the 3D golfer, scored shot by shot toward a goal, then a 5-of-8 test. **My game** (now its own tile on the home menu, with each player's profile): your bag (every club's carry, the band your middle 80% land in, total, gaps, side, launch and spin from your real Practice Ground shots), how each club behaves in practice (the miss side, shape, path and face, the coach's reads, the feels you tagged), how you play on the course (fairways and the miss off the tee, approaches short, long, left or right of where you aimed, clubs that play differently from practice), your putting on the drills green (makes by distance, how close your lag putts finish, three-putts, your start line), and your sessions to export. Every real shot is kept on your device. **Putting** (the drills green beside the Swing Lab: a floodlit tour green on a raised deck with a brushed frame, whose actuators, under it, reshape it between putts with a low hydraulic hum; a paved walkway and a terrace with benches and practice gear round it, paths and soft street lamps leading to it across the campus): pick a shape (Flat, Tour, Biarritz, Double plateau, or Shuffle for a new random one), a strength (Gentle, Tour, Wild) and a green speed (stimp 8 to 13); the nine holes never move. **Free putting** (tap the green to drop the ball, tap a hole to putt to it; gimmes on), **Pace ladder** (the green brings up a level lane: 10 to 60 ft, stop it in the 3 ft past the hole three times in a row to move up), **Make circle** (it brings up circles on a steady 2% and 4% slope: eight points round each hole at 3, 6 and 9 ft) and **Lag putting** (ten putts of 25 to 50 ft, scored by how close they finish). The slope grid shows the green in 1 yd squares, coloured by height against your ball, with beads running downhill; no numbers before the putt, and after it how far long or short it finished and where it started against your aim. When the green reshapes, it moves under you to the actuators' hum (which can be turned off) while the camera stays behind your ball looking at the hole (if the new shape leaves your ball on a slope too steep to hold it, it runs down to rest), and the camera glides to each new ball rather than cutting. Every hole has a small practice pin, the one you're putting to flying a yellow pennant. **Putting course** (a blockout; 18 holes over humps and hollows, a crescent ridge and a punchbowl, sunk in a floodlit hollow west of the tee line): play the full 18 (par 36), a quick nine (par 18) or long putts (par 36) in order from each hole's start marker, with a card against par 2 a hole (a gimme counts one more stroke, the burn is a stroke and replay, five putts without holing picks up for a 6), or free putting to any of the 18 cups; the same grid, camera and readout as the drills green, green speed 8 to 10. **Short game** (`short-game.html`, a blockout): chips and pitches onto a green on a 40 m turntable, like TGL's GreenZone. The table holds the green (about 505 m², five holes with practice pins, a full flagstick in the one in play), a pot bunker with a sod face, a flashed-face bunker, a flat-floored one, a short-grass run-off and rough; it turns and reshapes between shots, never with a ball down, to the actuators' hum. Six spots in one line hitting north: the table's own apron (5 yd short of the green after each turn), then 25, 35, 50, 75 and 100 yd, each with the range bay's turf drum for the lie (fairway, rough, sand as a lie only, native). Free practice (pick a spot and a pin; the pictures give the shot, and under the flight how far from the pin, the carry and the roll) and Landing spot (land it in a lit ring sized to the shot; the carry against the ring and how far each club rolls out). **New look** turns the table and gives the green a new shape (a setting does it after every shot, another moves the spot too); **Again** repeats the shot. The Table fly-out has the spot, the lie, turning by hand, the shape and its strength, the green speed and a setting for how short a chip your R10 reads (shorter shots are marked tool-only). Live swings play from the drum; one that comes while the table moves waits for the ball. The old wedge pods and tee stay as scenery. |
| **The Aerie** | Nine holes (par 36) on floating islands over the clouds: a pulled drive knocked down by a waterfall off an island hanging over the first tee, a blind drive at a hot air balloon, a short climb up grass terraces, a Cape over a cove of open sky, a wedge past a drifting island, a dogleg under a granite overhang, rock ceilings jutting from floating islands, and a climb to the clubhouse. Big landing areas and room around every green; the clouds play as a red penalty area (a drop beside where the ball went over). Landmarks from one hole show in the distance on others. |
| **Red Mesa** | Nine holes (par 36) across and between red-rock mesas, high on the plateau, each built around a classic idea: a Cape, a speed slot into a punchbowl, a Redan from a 70 m drop, a two-tier green past a long natural arch slung across the fairway, a double dogleg with cross waste, a Biarritz over a gorge with a steam train, a drivable par 4 through hoodoos, an Eden with a spring pond, and an Alps finish to the clubhouse. Real green complexes, bunker bowls, rough cuts, tee pads, native carries, sloped lies and pins that change each round. |
| **Hollowmere** | Nine holes through old limestone mine caverns (`course.html?c=hollowmere`): off a ledge at the mine mouth, down to a still lake, through a stalagmite forest, four holes round the Hollow (a vast vaulted cavern with a chasm and a curtain of falls pouring into it), a green cradled in a cracked-open geode, a glowworm grotto with giant mushrooms, and a finish through an eyelet in a rock fin up into a cenote open to the sky. Side caves glitter with crystal, and an ore cart rolls along the rails. Every hole goes up or down. The roof, walls and stalactites are solid rock, and a wall can kill a wild shot into a rubble lie at its foot. |
| **The Reclaim** | Nine holes through a city that nature has taken back, about twenty years on, in morning mist (`course.html?c=reclaim`, a blockout): off the platform of a broken elevated line, round a skyscraper lying on its side across the street, through a gutted tower's blown-out lobby, into a subway cave-in, under the snapped top of a tower propped on the block opposite and through a gap in its rubble on the crest, down into a quake-rubbled stadium with a sinkhole short of the green, across an overgrown square, along a tipped riverside street to a suspension bridge, hooking round a dock basin (cut the corner if you dare), and up a street torn open over a chasm, opening into the old plaza under a leaning clubhouse. Cracked asphalt, rows of stopped cabs, ivy hanging off the towers; facades soak a wild ball into the rubble at their foot. |
| **Rimeholm** | Nine holes across a glacier at night under the aurora (`course.html?c=rimeholm`): packed-snow fairways, crevasses and a moulin to carry, a frozen lake that skates the ball on, powder bunkers that bury it, a black basalt cliff with a frozen waterfall, hot springs and warm moss round the greens, braziers along the lines and a Norse longhouse on the ridge by the 9th. |
| **Wrecker's Reach** | A true links on a spit of dunes where a sandbar has taken ships for centuries, in a storm clearing late in the afternoon (`course.html?c=wreckersreach`, art pass 1: silver-grey wrecks, swaying marram, the storm going away over the lagoon): firm turf that runs, a strong steady sea wind, sod-faced pots, fescue and pale dunes with tussocks of dune grass that stop a ball dead. Out to the point past a galleon on her side and a tidal pool with a frigate's masts in it, home along the lagoon through a field of 22 pots to the Wrecker's Inn. The 1st and 9th share a fairway, the 2nd and 8th a double green. |
| **Mini games** | Twelve on the menu, each tile a drawing with the game's name in it (Zombie Siege and Carnival Booth were retired on 15 December 2026). **On a Roll** (new, co-op: roll a snowball 28 m across through rings of fire on a snowfield sunk in a pit (no edge to fall off), one of you on each of two facing ledges; land near it to shove it, hit it in flight to send it further; a computer partner or solo if you're alone, or two people in turns), **Spot Claim** (new: a 3x3 board of spots with a raised tee on each side; land in a spot to claim it, land in a rival's to steal it, three in a row wins; real time against one to three computer rivals, or two to four players in turns; three scenes: a games-night table, a tournament field below a castle, and a ruined court of giant chess pieces), **Cannon Duel** (new: a real-time duel against the computer, knocking down the six pieces of their fort and then their gun before they do the same to yours, in three scenes: hill forts, pirate ships on a swell, space battleships with asteroids drifting between), **Photo Finish** (a race to 12 against one to three computer racers, in three scenes: land on your ring to run a toy derby horse, fly the ball into a carnival clown's mouth to swell a balloon, or land on three fuel pads to launch a rocket), **Trouble Shooters** (a race against spreading trouble with three scenes, gophers tunnelling toward the championship green, wildfire round a canyon town and leaks cracking across a dam toward its keystone; land a ball on a spot to stop it; one player for now, online co-op and computer partners to come), **Shape It** (fly through gates and rings that trace a shot shape, in three scenes with the same game in each: out of the open launch bay of a spaceship, between balloons at a fiesta above the clouds, or through jets and hoops of water at a resort lake's fountain show), **Zombie Siege** (bomb the horde before it breaks your fence, on a fog-bound farm at night) **Island Hopper** (hop floating islands above the clouds, three lives) and **Golf HORSE** (call your shot on a basketball scoreboard in a floodlit cul-de-sac, with Topgolf-style light-up targets; Dusty joins if you're alone) are playable, for 1–4 players, each with their own difficulty. **Shooting Gallery** (a booth with four bays looking into a backwoods camp of 48 targets at every height and depth; hit any of them in the air, hit the glowing dot for double, and in a group race to claim, steal and lock them; a blockout for now) **Carnival Booth** (a life-size tin shooting gallery: cans, bullseye boards, gliding ducks and the prize bell, for tickets and a plush) **Wedge Ladder** (climb a ladder of landing zones down a runway at sunrise with your wedges) and **Golf Bowling** (ten frames of real bowling down the runner rug of a giant toy room, with toppling pins) are playable too. Glass Tower is next. A new zombies game in the spirit of Call of Duty Zombies is being built (`zombies.html`, not on the menu yet: hold an old arcade in an abandoned amusement park at night, moving between its windows by the map, buying special balls, perks and doors). Design in [docs/MINIGAMES.md](docs/MINIGAMES.md). |
| **My game and players** | The home menu's fifth tile. Several players can share a device, each with a profile: a name, a hand, a distance level (Junior, Short, Average, Long or Tour, by how far the driver carries: 120, 170, 215, 255 or 285 yd), the Simple or Detailed shot view, preferred tees (suggested, or pinned) and a bag picked from the full list (driver, 3, 5 and 7 woods, 2 to 5 hybrids, 2 to 9 irons, the pitching wedge and wedges from 50° to 60°; up to 14 plus the putter). A new player's distances start from their level and turn into their own as they hit each club (fully their own after 8 shots; clubs they haven't hit yet scale with the ones they have), and those drive the club strip, the club suggestions and the tees. A **Guest** hits with a level and a hand, and their shots count for nobody. The chip at the top of the menu, the range, coaching, short game and putting says who is hitting; tap it to switch. Courses and mini games open on **Who's playing?**: tap players in hitting order (each with their own suggested tee on a course), add a guest or a new player, and play in turn, with a score for each player. The first profile made on a device takes the shots already recorded there. |
| **Signing in** | To play, one account is signed in on the device: type your email on the home screen and then the 6-digit code it sends (no password, no link). It stays signed in, even offline; only the very first sign-in on a device needs the internet. An account is a household: its players appear on every device signed in to it, with their shots, so My game shows the same numbers on the phone and the PC (changes to a player made on two devices: the latest wins). Anyone else at the tee hits as a **Guest**. Players who were on a device before accounts join the account as they are; if that leaves two players with one name, **My game › Profile › Merge into another player** puts them together (it never happens by itself). **Give a player their own account** (same place) moves them out: enter their email, they type the code it sends on this device, and their shots, putts, rounds, bag and settings go with them, while your scorecards keep their scores on rounds you played together. **Sign out** and **Delete my data** are there too. |
| **Online** | Friends, leaderboards and what everyone played lately, on the Online tile. Each account has a friend code (and its QR): add a friend by typing or scanning theirs, and they approve it. Friends see each other online (and where: playing a course, a mini game, practising) and appear on the leaderboards: the best 9-hole round on each course, each score showing its tee, and the best score in each mini game and difficulty. Only finished rounds of real swings count. Friends only ever see the account holder's name and scores (choose the holder in My game › Profile), never your bag, swing numbers or other players. **Playing together:** on Play, open a room, invite friends who are online (they get the invite on whatever page they're on), pick the course, Take turns or All at once, and each player's tee, then Start: everyone's device opens the course. Each plays on their own sim with their own R10; a friend's shot flies in their colour and their ball shows on the hole and the map. Taking turns, the farthest from the hole plays first and your camera watches each shot from behind their ball; all at once, everyone hits when ready and waits at the next tee for the others. The column on the left shows who's where, with six one-tap reactions. **Golf HORSE and Golf Bowling** play online too: open the room as HORSE (to HORSE or PIG) or Bowling, each player picks their own difficulty, and you take turns as at home; a friend's shot flies from the same tee in their colour and the result is the same on every screen. |

## Play

- **Online:** https://rhysfreitas.github.io/VibeGolf/ (the repo is [rhysfreitas/VibeGolf](https://github.com/rhysfreitas/VibeGolf))
- **Locally:** `npm start`, then open http://localhost:8080. Any static server works; the pages use ES modules, so opening them from `file://` does not.
- **Install as an app:** tap **Install app** on the title screen. Chrome and Edge (desktop and Android) show their install prompt. On iPhone/iPad it is Safari's **Share → Add to Home Screen**, and on a Mac with Safari it is **File → Add to Dock**. Firefox on desktop can't install web apps. Once installed, VibeGolf runs full screen and works offline.

Every course starts on a **round setup** screen (after **Who's playing?** when the device has more than one player): four sets of tees (suggested from the median of your recent drives, or your level until there are some) and the conditions: time of day (morning, midday, golden hour, night), wind (calm to strong, any or a set direction), weather (clear, high haze, overcast) and temperature. Each course opens on its own signature conditions. Hole cards show a "plays like" yardage that includes the climb or drop to the green and the course's altitude. A round is saved on your device after every stroke: if the page reloads or the phone locks, the setup screen offers **Resume** (for 18 hours).

Without an R10 connected, every swing is simulated from tour-average launch data with realistic dispersion. Shot data can be adjusted in the range's **Adjust** panel.

### Controls

The layout is built for a phone held sideways (landscape), like a launch-monitor setup. The camera stands just behind the ball, which sits at the bottom center of the screen, and the controls are on the left. It also works on a desktop or tablet, and in portrait.

| | Range | Course |
|---|---|---|
| Hit | **Hit** (bottom left), or `Space` | **Hit** (bottom left), or `Space` |
| Simulated shot | Only in **test mode** (Settings on the home screen; off by default, so the game takes your R10's shots and nothing else is on the screen). Then one small button bottom left opens the shot tool: club, Normal / Punch / Stinger, a shape line to drag, a swing-length bar (% of full), Ideal and Hit. Settings (top right) has tracers, sound, conditions, flight trim and exact launch numbers | The same shot tool (Auto plays the suggested club and swing length). Tap the course or the corner map to aim at a spot; ⤢ on the map shows the whole hole |
| Aim | Drag the dashed aim line left or right, or `←` `→`. The crosshair beside the shot pill is Auto-aim (off by default) | Pick a target, or tap the course or the corner map: that aims you there and sets the club and swing length. Then drag the dashed line (or `←` `→`) and the swing-length bar to fine-tune. Auto-aim picks both for you and lands the shot on your target, curve and all |
| Numbers | **The picture bar**: each number on a small picture of what it measures, straight on the scene. At address the bottom corners show your lie (the club behind the ball on the surface, tilted to the slope, and what it does to carry) and the wind. After a swing, bottom left the club meets the ball and it leaves at its launch angle (club and ball speed), bottom right the ball from behind with the spin arrow on it and the direction it went (spin, the miss in yards, the shape), above it the flight (carry inside the arc, total where it stopped, the peak), top right the top view of this club's shots, and below the ball the club (tap to choose; the dot is green when a swing will be taken). **Detailed shot pictures** (Settings) adds the club from above (path, face, start, face to path), attack, smash, spin axis, landing angle and this club's last shots: tap one to see it again. Tap the pictures for the shot detail; tap the top view for Session, the line under it for the lie and wind. The shot stays up until your next swing. Left-handed players: switch on Left-handed on the home screen's Settings | The same pictures in every corner, two states each: before the swing the lie bottom left, the shot ahead right (a dotted arc to the flag: the distance to your target, the height change, what it plays after lie, air, wind and height) and the wind under it; after it the shot hit (impact, the flight with where it finished and what's left, spin and direction), kept until your next swing or until you plan the next one (a target, a map tap, a club); tap the right corner to flip between them. The hole map carries yardages: back, pin and front of the green, and the carry over (or the distance to) the nearest hazards. The top left is a glass strip with the course, hole, par and yards, the hole's name and your stroke under it. The short game and the mini games use the same pictures for each shot; Coaching's Watch my swing reads in the detailed view, and Learn a skill draws its goal on the pictures it needs |
| Putting | On the drills green the shot tool is just the putter: the bar is the pace of your stroke and the dashed line your start line (drag across the view, or `←` `→`). **Ideal** putts exactly that; **Hit** (or `Space`) misses a little like a good amateur. **Green** (bottom right) has the shape, strength, green speed, gimmes and the grid; **Drills** (top right) the four modes; **Again** puts the ball back for the same putt | On the courses you still tap **Putt** (by the odds) until they get the putting core |
| Putting course | As on the drills green, but the bar tops out at 8 m/s for the long putts. **Rounds** (top right) picks the full 18, the quick nine, long putts or free putting; **Card** shows the scorecard; **Green** has the green speed, gimmes and the grid | On the courses you still tap **Putt** (by the odds) |
| More | **Lie & wind** (the line under the top view) opens the range's lie and conditions: uphill or downhill (up to 12%), ball above or below your feet (up to 10%), fairway, rough, sand or native, the wind's speed and where it blows from (the 3 × 3 grid; the centre is calm), the air (cool, mild, hot; sea level to 8,500 ft) and firm links turf, and Reset. Shots hit with any of these set stay out of My game's Bag. **Session** (tap the top view) opens the dispersion map, gapping and shot list. **Practice** (top right) switches between Range and Coaching. In Coaching, the chip under the title shows what the coach is doing; the shot tool's **Swing fault** plays simulated shots with a fault so you can try the coach without an R10. `X` clears tracers, `1`–`8` pick clubs | **Play to** (under the hole card) picks the target. Tap the corner map, or press `M`, for the whole hole |

## Connect the R10

### Direct, over Bluetooth (no bridge)

VibeGolf talks to the R10 itself, straight from the browser.

1. Switch the R10 on and **close the Garmin Golf app** on every phone nearby: the R10 talks to one device at a time.
2. In the game, tap the **R10** status, pick **Bluetooth**, and tap **Connect R10**. Choose *Approach R10* in the browser's list.
3. The dot turns green when the radar is armed. Live shots are tagged **R10** in the readout.

While you play, the game keeps the screen awake (where the browser allows it), so the phone beside the R10 doesn't dim and drop the link. A swing a moment early, before the last ball has stopped, is held and played when the game is ready; one far too early is refused with a message rather than played from a lie you hadn't seen.

If it won't connect, pair the R10 once in the phone's or PC's Bluetooth settings and try again. **On Windows, pair it first:** turn Bluetooth off on any phone that has used the R10, hold the R10's button until its light is solid blue, then Settings › Bluetooth & devices › Add device › Bluetooth (set "Bluetooth devices discovery" to Advanced if it isn't listed). Windows shows it as "Not connected" afterwards; that's normal. Then Connect R10 in the game. If the R10 isn't in the chooser's list, swipe the Garmin Golf app closed (it holds the R10 even in the background, and a connected R10 stops showing up), switch the R10 off and on, and try again; after an empty chooser the popover also offers **Show all devices**, which lists everything nearby so you can pick the R10 whatever name it shows under. On iPhone the home-screen app runs in Safari, which has no Bluetooth: open the VibeGolf address inside Bluefy itself. **R10 to ball** (in feet) is optional: set it and the game sends it to the R10 as its tee distance; leave it blank to keep the R10's own setting. Where the browser remembers the R10 (Chrome), each page reconnects by itself; otherwise the status reads **R10 · tap** and one tap on **Connect R10** links it again.

| Device | Browser |
|---|---|
| Android phone or tablet | Chrome, Edge |
| Windows or Mac | Chrome, Edge |
| iPhone or iPad | **Bluefy** (a free Web Bluetooth browser in the App Store; Safari has none) |
| Safari on Mac, Firefox | no Web Bluetooth: use the bridge below |

**Keep my R10 connected.** Normally each page holds its own link, so moving from the menu to the range or a course reconnects (a second or two, or a tap where the browser can't reconnect by itself, as in Bluefy). **Keep my R10 connected** on the home screen opens `app.html`, which holds one link for the whole session and plays every page inside it: connect once, and it stays up across menus, courses and games. Back, the course links and reloading all work as before (a reload comes back to the page you were on). On a notched phone the game sits inside the safe area there, so you may see thin black bands at the notch. Nothing changes if you don't use it. With the capture on, open `app.html?r10debug=1`.

### The Windows app

**VibeGolf for Windows** is the game in its own window, built round the hub so the R10 stays connected everywhere. Download `VibeGolf-Setup-x.y.z.exe` from the repo's [Releases](https://github.com/rhysfreitas/VibeGolf/releases) and run it. The installer isn't signed, so the first time Windows shows **Windows protected your PC**: click **More info**, then **Run anyway**.

- **The R10:** the first time, press **Connect R10**. The app picks the R10 itself (or lists what it finds if there's more than one device to choose from) and remembers it. From then on it reconnects by itself when the app starts, with no tap and no chooser. **R10 › Forget my R10** starts over.
- **Offline play:** the app carries its own copy of the game, so it plays with no internet. When it starts online, it fetches whatever changed on GitHub (just the changed files) and shows **Update ready · Restart**.
- **Keys:** **F11** full screen; **Alt** shows the menu; **Ctrl+Shift+H** home; **Alt+←** back; **Ctrl+R** reloads the page without dropping the R10. The PC stays awake while you play. The window comes back where you left it.
- **Your saved data** (sessions, best scores, settings) doesn't move over from Chrome by itself: in Chrome, open **My game › Sessions › Export all**, then **Import** that file in the app.
- **Help › Open the log folder** has the app's log for when something's off; **R10 › R10 capture** turns on the R10 capture.

**Play data.** To tune the games and courses from real play, every shot keeps more than the R10's numbers: in a mini game, what the game asked (the shape and gates, the lane, the rung, the call, the target) and what happened (through or not, the miss in yards and why); on a course, where each shot came to rest on the hole, on what, the club the game suggested and the one you used, and any hazard it found; and a record for each round (each player's level and score, the shots, how long it took, finished or left and where) and each course hole (score, putts, tee, conditions, time on it). Each mini game's end screen asks **How did that feel?** (Too easy / About right / Too hard; one tap, skip it if you like). Records carry the player's profile id (a device id before any profile; a guest's level and hand), never a name, plus which version of the game and its tuning ran, and whether the swing was a normal one for you with that club (judged against your Bag once a club has 8 shots there). It is kept on the device and uploaded automatically to your account on VibeGolf's server (a Supabase database) a little after each shot and when you leave a page; with no connection it waits and tries again, and the first time a device connects it sends what it had already kept. Your account's devices read your own records back; only the owner reads anyone else's, for tuning, and only for players with sharing on. **Share play data** on the home screen's Settings (on by default) turns uploading off for that device. **My game › Sessions › Export all** still saves a copy as a file. Simulated swings are never uploaded (`?recsim=1` records them, marked as simulated, for testing).

**Debugging.** Open any page with `?r10debug=1` (it stays on across pages until `?r10debug=0`). The popover then shows a **Capture** row: play a few shots, then **Save** (or **Copy**) and send the file. It holds the frames and decoded messages both ways; the R10's own identity (serial number, names) is left out.

The protocol comes from [10over](https://github.com/divotmaker/10over) by Eric Thill (MIT or Apache-2.0), a reverse-engineered client for the R10. VibeGolf isn't affiliated with or endorsed by Garmin.

### Through the bridge (fallback)

For browsers without Web Bluetooth, a small **bridge** runs on the same computer. Existing R10 connectors already speak **GSPro Open Connect**. The bridge pretends to be GSPro for them and relays each shot into the game over a WebSocket.

```
R10 ──Bluetooth──> connector (OpenLaunch Connect, gsp-r10-adapter, …)
                       │ GSPro Open Connect, TCP 921
                       ▼
                  bridge/  ──WebSocket ws://localhost:8921──> VibeGolf
```

1. Install [Node.js](https://nodejs.org) 18 or newer.
2. Start the bridge:
   ```sh
   cd bridge
   npm install
   npm start            # options: --tcp 921 --ws 8921
   ```
   On Linux, ports below 1024 need `sudo`. Otherwise pick another `--tcp` port and point the connector at it.
3. Start your connector in GSPro mode, pointed at `127.0.0.1` port `921`:
   - [OpenLaunch Connect](https://github.com/chgl42/openlaunch-connect) (macOS): direct Bluetooth to the R10, no phone needed.
   - [gsp-r10-adapter](https://github.com/mholow/gsp-r10-adapter) (Windows): see its README for the direct-Bluetooth and Garmin-app relay modes.
4. In the game, tap the **R10** status, pick **Bridge** and press **Connect** (default `ws://localhost:8921`). The dot turns green when shots are flowing. The game sends the club you select back to the connector.

Chrome and Edge allow a page served over `https://` to reach `ws://localhost`. If your browser blocks that connection, run the game locally with `npm start`.

## Cameras (being tested)

Cameras are coming for putting into the screen and for swing replay with lines drawn on your own video. Phones are the cameras: the game device faces you (a phone's front camera, or a laptop's webcam) and a second, older phone films down the line. This first stage only tests the link and measures what each phone delivers.

**Camera check** (`cam-check.html`, linked at the bottom of the Practice Ground page) runs on the game device:

1. **Start this camera.** The game device's own camera: the face-on view, and the eye that reads the phone's code.
2. **Add a phone camera.** A QR code appears. On the other phone, point its **Camera app** at it and tap the link. The phone opens the camera page (`camera.html`), starts its camera and shows its own code.
3. **Hold the phone's screen up to the game device's camera.** They link. Nothing is hosted: the codes carry everything the two need to find each other on your Wi-Fi (or a phone's hotspot). Can't scan? The pairing panel has a link to send to the phone and a box for the phone's code.

Each camera gets a tile with its frame rate, size and how evenly its frames arrive; a phone's tile also shows what the phone itself sees and sends, what arrives, the round trip and the two clocks. The bar has **Drop test** (drop a ball in front of the camera: from the fall it works out how good the frame times are, against gravity), **Record 3 s**, **3D load** (draws the Practice Ground behind, to see if the device keeps up), **Latency clock** (point a phone at it: the picture shows the delay), **R10 shots** (every shot the R10 sends; putt to see whether it reports putts) and **Copy report** (everything as text for the chat).

The camera page opened on its own (no code) tests that phone by itself, with the same numbers and the drop test. It runs on an iPhone 6 (iOS 12 Safari). Keep the phones plugged in and turn Auto-Lock off: a web page can't keep an iPhone awake.

The plan and what each stage measures are in the project brief (`claude/brief-camera-putting-coaching.md`). The PC app will hold these links across pages; until then a link lasts as long as the Camera check page.

## How it works

```
index.html            title screen
practice.html         the Practice Ground's page: Range, Coaching, Putting, Putting course, Short game
my-game.html          My game: Profile, Bag, Practice, On the course, Putting, Sessions (?demo=1 for example data; #new adds a player)
courses.html          Play Golf: pick a course
online.html           Online: friends, leaderboards, activity, and rooms to play together
range.html            the Practice Ground (?mode=range|coach)
putting.html          the drills green (?mode=free|pace|circle|lag)
putting-course.html   the putting course (?mode=full|quick|long|free)
short-game.html       the short-game turntable (?mode=free|landing&spot=17|25|35|50|75|100)
course.html           the courses (?c=aerie, ?c=redmesa, ?c=hollowmere, ?c=reclaim, ?c=rimeholm, ... ?c=wreckersreach)
src/physics.js        ball flight, bounce, roll, cup (pure functions, SI units, no Three.js)
src/launch-monitor.js live shot link (Bluetooth or bridge) + connection popover, shared by every page; inside the hub it passes through to the hub's link
app.html, src/hub.js  the hub: holds the R10 link for the whole session and plays the pages in a frame below it
app/                  VibeGolf for Windows: the Electron shell round the hub, its updater, the installer build (app/README.md)
src/r10/protocol.js   the R10's wire protocol (pure: COBS, CRC, GFDI, protobuf, the session)
src/r10/ble.js        the thin Web Bluetooth transport for it, and the ?r10debug capture
src/range/main.js     range page: tracers, cameras, session stats, practice menu
src/world/practice-ground.js the Practice Ground campus: stations, lights, screen, Swing Lab
src/world/drills-deck.js the drills green on the campus: the deck, the reshaping turf, the machinery, the lamps
src/putting/          putting: green speed, the cup, the roll (putt.js), the grid and beads, the drills green's shapes, the modes; the putting course's ground (course-ground.js, baked into course-field.js) and holes
src/range/coach-ui.js the coaching screens: readout, cause cards, chip, progress, drills, explorer
src/range/bay.js      the tilting tee between shots: carousel, tilt, the next ball (pure)
src/range/conditions.js the range's lie, wind, air and turf (pure); cond-ui.js its fly-out
src/lie.js            the lie rules, shared by the course and the range (pure)
src/coach/            coaching rules (pure), club windows from the flight model, the condition
                      catalogue, fault presets, the trust checks (club data, spin), and the 3D
                      swing mannequin with its lessons
src/recorder.js       the session record: every live shot, kept on this device, with export; play data's
                      game asks and outcomes, round and hole records, and the stamp on each
src/telemetry/        play data: the stamp (player, build, device, fair swing), who is hitting, the
                      upload sink and its queue, the Supabase sink, the courses' tuning versions
supabase/migrations/  the play-data server's schema (the table and the functions the game and reviews use)
src/minigames/play-data.js each mini game's ask and outcome (pure); targets.js the design targets
tools/tuning/         the tuning review's report (report.mjs), the targets table, the headless check
src/mygame/           My game's numbers and tendencies (pure), its page, example data
src/profiles.js       the players on this device (pure core) and who is hitting; src/players.js, src/players-ui.js its glue and screens
src/distances.js      a player's carry for each club: the level's estimate blended into their own shots (pure)
src/course/main.js    course renderer, round setup, course-management UI, cameras, scoring
src/course/terrain.js ground, surfaces and rock for a hole (pure; shared with the physics and tests)
src/course/round-save.js the round in progress, saved after each stroke (pure)
src/course/field-code.js how sampled ground is packed in the generated course files (pure)
src/live-queue.js     holds a real swing that arrives a moment early (pure)
src/wake.js           keeps the screen on during play
src/menu-bg.js        each menu's background: its own picture, or a slow crossfade through the courses, the games or all of it
src/adaptive-res.js   lowers the resolution when frames run long (the course)
src/course/conditions.js time of day, wind, weather, temperature, tee suggestion (pure)
src/course/aerie.js   The Aerie's holes; red-mesa.js Red Mesa's (the course builder's format)
src/course/sky-props.js  The Aerie's floating islands, rock, falls, balloon and distant landmarks
src/course/relief.js  penalty relief: the clouds as a red penalty area
src/course/mesa-world.js Red Mesa's floor, cliffs, arches, hoodoos, plants, props and wildlife
src/course/cave.js    caverns (pure): the roof and walls, openings to the sky, stalactites
src/course/cave-world.js Hollowmere's roof, sunbeams, lanterns, crystals, glowworms, mushrooms and falls
src/course/hollowmere.js Hollowmere's holes (generated by tools/hollowmere from the plan's hole data)
src/course/reclaim.js The Reclaim's holes (generated by tools/reclaim from the plan book's data: sampled ground, buildings)
src/course/city-world.js The Reclaim's city: ruined towers, the El, fallen spans, cars and cabs, ivy, the bridge, water
src/course/rimeholm.js Rimeholm's holes (generated by tools/rimeholm from the plan book's data)
src/course/ice-world.js Rimeholm's glacier: seracs, crevasse walls, the frozen falls, the hall, braziers, aurora, moon, animals
src/course/minimap.js corner hole map
camera.html           the camera phone's page (iPhone 6 / iOS 12 Safari: plain scripts only)
cam-check.html        Camera check: pair phones, measure frame rates and timing, the R10 shot log
src/cam/core.js       the camera link's maths (pure, plain script): QR-sized offer/answer codes, frame stats, the drop test
src/cam/grab.js       what the browser can do, a time per frame, frame samples, the drop test (plain script)
src/cam/link.js       cameras as sources (this device's, phones over WebRTC), pairing, reading the QR, recording
bridge/               GSPro Open Connect → WebSocket relay (Node)
vendor/three-r147/    Three.js r147 plus Sky and Line2 add-ons, vendored so the app works offline
vendor/qrcode-generator/, vendor/jsqr/  drawing and reading the pairing QR codes (MIT, Apache-2.0)
tests/                physics calibration, coaching rules, mini games, bridge and R10 protocol (`npm test`)
```

**Ball flight.** The flight is integrated with RK4 at 240 Hz, using gravity, drag and Magnus lift. The drag coefficient rises with spin ratio and below about 50 m/s (Reynolds effect). The lift coefficient saturates with spin ratio, and spin decays exponentially. The coefficients were fit to TrackMan PGA Tour averages. Carry, apex and landing angle land within about 4% from driver to pitching wedge, and `npm test` fails if a change drifts more than 5%. Air density comes from temperature, altitude and humidity. Wind acts on the ball's speed through the air, so a headwind costs more than a tailwind gives.

**Coaching.** Each shot becomes impact numbers (face, path, attack, spin loft, smash, start line). Target windows per club start at the TrackMan tour averages and scale to your club speed through the flight model, so the LPGA averages fall out at their speeds. Four shots with one club that agree raise a condition; when several do, the root cause wins (setup, then path, face, low point, strike). The full design is in [docs/COACHING.md](docs/COACHING.md).

**Ground.** Bounces use an impulse model with Penner's speed-dependent restitution. Friction depends on spin, and each surface (fairway, green, rough, sand) has its own turf loss. Bounces come off the ground's own slope, so a sidehill kicks the ball down it and an upslope shortens the run; rolls feel slope and rolling resistance. On the course, the ground function returns `null` over open air, so balls can fall into the clouds, hit cliff faces or roll off edges. Red Mesa adds a canyon floor under the mesas, and arches and hoodoos the ball bounces off.

## Developing

- `npm test` runs the physics calibration, the bridge end-to-end tests and the R10 protocol tests (10over's golden bytes and a fake R10).
- Change a page, refresh the browser. There is no build. Push to `main` and GitHub Pages redeploys in about a minute. The service worker fetches from the network first, so pushes show up on the next load.
- Course holes are data in `src/course/aerie.js` and `src/course/red-mesa.js`. Each island is a superellipse with a top height and rock depth, plus optional green, bunkers, waterfalls and trees. Tees per set, targets and drop zones sit beside the islands; Red Mesa adds a canyon floor, painted fairways and washes, ramps, rock you can hit (arches, hoodoos, boulders and rockfalls), groves and props. Trees on both courses are in play. The format is described in CLAUDE.md.
- Test hooks for headless screenshots: `window.__lowq = true` (set before load) lowers render quality, `__advance(seconds)` steps the simulation, and `window.__pose = { pos, look, fov }` poses the course camera.

## Roadmap

- Coaching: tune the thresholds from recorded R10 sessions (a replay tool), tempo as a skill and a coach read (the tempo bar is on the coaching pictures), hands-free, the swing profile in My game; more lessons; the short game's art pass and the R10 chip test
- Mini games: the zombies game (stages 1 and 2 built, the core and the economy: `zombies.html`; then the special zombies and its place on the menu), then Glass Tower
- Play Golf: multiple players, each on their own tee (set by their difficulty)
- Course builder that reads and writes the hole format
- Red Mesa's back nine
- Cameras: putting into the screen with the slope grid, then swing replay with lines on your video feeding the coach (camera link being tested; see Cameras)
- The Windows app: phone cameras paired by QR with nothing hosted, then the projector as its own display (the hub and the app itself are done)
- Native wrappers for iPhone, so it works without Bluefy: swap `src/r10/ble.js` for a native BLE plugin (waiting on the Apple developer account)
