# Decisions and pre-build check results

## 2026-12-03 pre-build checks
- Lidar: 1 m DEM exists (USGS 3DEP, TN_DavidsonCounty_D22, published 2023-01-30, tiles x51y400 and x51y401, about 340 MB each). Point clouds: same D22 project (2022 collection, 4 LAZ tiles of 26 to 35 MB). Older 2007 and 2011 sets also overlap, ignore them. Gate passed.
- OSM (bbox 36.139..36.151 N, -86.812..-86.794 W): 488 buildings (235 named, 49 with height or levels), 909 footways and paths, 612 road segments, 98 trees, 34 benches, 6 entrances, 0 street lamps. Gate (90% of buildings) cannot be checked without a reference list, so it is open.
- OSM geometry extends to 36.135..36.154 N, -86.818..-86.793 W, so the bbox could be trimmed or shifted.
- Named in OSM: Kirkland Hall, Kissam Center, Rand Hall, Alumni Hall, Sarratt, Commons Center, Heard Library. Not found by name: Zeppos, Roth, Carmichael, EBI. Need the exact names or they are untagged.
- Toolchain: Node 24, Python 3.15 present. GDAL, PDAL, rasterio, pyproj missing (Homebrew is available).
- Not done: baseline perf (needs the real laptop), per-asset license checks (nothing sourced yet).

## 2026-12-03 chunk streaming without a worker
- P1-4 says "in a worker". Skipped: chunk parse plus mesh build costs at most 10.1 ms per operation on the main thread, with 2 loads per frame cap. The 292 s walk (perf:stream) had p99 19.6 ms, max 38.9 ms, 0 frames over 50 ms, and meshes and heap flat. Revisit if chunk content grows (per-chunk trees, interiors).

## 2026-12-07 Alumni Hall level 1 interior
- Asked for directly by the user, ahead of the PRD's Phase 6 interiors gate. Built on the EBI pattern: an extractor (tools/python/extract_alumni_interior.py) writes shared/alumniInteriorPlan.ts, and BuildingAccess now keeps a table of fitted interiors by building id.
- Source: a raster screenshot of the READY level 1 plan, kept in data/reference/alumni-hall (gitignored). Walls come from the plan's white wall fill. Doors, windows, exits and furniture anchors are placed by hand from the door swings.
- Registration: 27.72 px per meter, matched to the fitted exterior's wing faces and lawn door centers. The plan's center block is about 2.4 m shallower front to back than the exterior massing (u -52.4..-62.0 against -51.25..-63.16). The interior follows the plan. The exterior spine may need a refit.
- Room uses from the plan's space codes and the renovation photos: 100 Lounge (650, wood paneling, plaster ceiling, fireplace), 103 Bamboo Bistro (630, lime banquettes, bamboo glass) with servery 105 behind a counter, 117 Graduate School (310). 102, 103A, 104, 106, 109, both elevators, stair 100S1 and the 117 offices are sealed doors. Stair 100S2 is shown but closed off with a railing until upper floors exist.
- The room 103 to 111 door and the 108 to 111 door beside stair 100S2 are left open, as they are the only routes between those rooms on the plan.

## 2026-12-07 Kissam Center levels 1 and 2 interior
- Asked for directly by the user. Same pattern as Alumni Hall: tools/python/extract_kissam_interior.py reads the two READY plan screenshots (data/reference/kissam, gitignored) and writes shared/kissamInteriorPlan.ts; src/world/kissamInterior.ts builds it.
- Registration: 15.8 px per meter on level 1 and 20.1 px per meter on level 2, from printed room areas (C101, C103, C105, C100V3 and C210, C211, C216, C217). Plan right is +u and plan down is +w on both plans. Level 1 is centered on the OSM footprint; level 2 is pinned to level 1 by the elevator shaft. The two levels agree within about 0.3 m at the outer walls.
- Level 2 floor is 4.5 m above level 1 (26 risers of 0.173 m). The main stair C100S16 is an L of solid steps; a test walks the real Walker up and down it.
- The two Great Halls (C108 west, C100C3 east) are double height where the level 2 plan says "Open to Below". Their roofs follow the exterior gables: walls to an 11.25 m eave, clerestory from 9.45 m, glazed outer gable, wood deck and king post trusses. C211 and C217 are mezzanine lounges with guard rails at the void edges.
- C109 is The Kitchen and Market. The curved buffet counter follows the orange arc on the plan, with the cook line behind it against the kitchen wall. The market fills the south east of C109. Finishes (cobalt counter tops, maple and orange wood fronts, navy soffit, mosaic column, coolers, gondolas, produce crates, blue sign column) come from the 2016 FoodService Director photos.
- C216 is drawn as a tiered classroom: six curved rows around a point at the east wall, each 0.12 m lower toward the front, entered through C216A and C216B at the back. The plan shows curved rows but not their heights, so the step is a guess. The level 1 ceiling under it is lowered to 3.3 m to make room.
- C210 follows the user's photo: maple tables for two facing a screen on the west wall, mustard east wall with tall maple panels, a raised coffer with linear pendants, roller shades.
- BuildingAccess now accepts extra light groups (InteriorBuild.layers). Each group's lights only reach its own meshes, so each floor gets its own ten lights.
- Service rooms (kitchen back of house, restrooms, stairs C100S15, C100S17, C200S2, elevators, closets) are sealed doors.

## 2026-12-15 Vehicle jumps, stunt ramps and the shared FSAE car
- Asked for directly by the user. Neither jumps nor ramps are in the PRD. The user chose "arcade boost plus stunt ramps" over pure physics.
- Cars, bikes and scooters keep the climb rate of the ground and fly when it falls away faster than gravity (src/vehicles/airtime.ts). Vehicle gravity is 13 m/s2 and a take off gets 1.35 times its climb speed (CONFIG.airtime; launchBoost 1 is pure physics).
- No ramps on campus (the user's rule). All five sit in Centennial Park, across West End Avenue (CONFIG.ramps). They are a surface calculated in code, not collision meshes, because the car reads a mesh slope as partly hitting a wall. Students on foot can walk up them; the crowd ignores them.
- There is one FSAE car per multiplayer room. The relay follows it from its driver's poses and tells everyone where it was left. It has one seat.

## 2026-12-15 Sit anywhere and the eight-emote wheel

- Every drawn chair, sofa, toilet, patio chair, bench, lounger and bleacher is a seat. Outdoor ones come from the building data: patio tables seat themselves, and a slab becomes a bench by adding `sit` (which way the sitter faces).
- The FirstBank Stadium bowl has no modeled chairs (painted stripes on tall concrete steps), so it has no seats.
- The emote wheel is a ring (ten since the scuba and Pat emotes) with a see-through middle. New emotes go on the end of `EMOTES`; network codes of older ones never move.

## 2026-12-15 Hills pull vehicles
- Asked for directly by the user: cars barely rolled downhill. Slopes now pull cars, bikes and scooters (src/vehicles/slope.ts), with gravity at 14 m/s2 so it feels quick (CONFIG.hills).
- A hill holds back someone on the throttle by at most 3 m/s2, so every bank on campus can still be driven up.
- A coasting car rolls until something stops it. The handbrake holds it on a slope.

## 2026-12-20 Chancellor NPC (real person override)
- Asked for directly by the user, overriding the generic-NPC and no-real-people rule in AGENTS.md and docs/PRD.md for this private friends-only game.
- Models Vanderbilt Chancellor Daniel Diermeier in a charcoal suit, white shirt, and dark slate-navy tie, with swept-back wavy salt-and-pepper hair, high rounded hairline, and tailored facial features.
- Public Wikimedia Commons portraits were used as private visual reference only and are not copied into the repo, assets, or textures.
- Rolls a 10% spawn chance once per play session/load (once playing), shows a brief toast hint when spawned nearby, strolls the sidewalk graph, and says a comedic line when approached.

## 2026-12-20 Mr. C mascot NPC (mascot rule override)
- Asked for directly by the user, overriding the rule in docs/PRD.md against using the Commodore mascot without permission for this private friends-only game.
- Models the modern Vanderbilt Mr. C mascot (black and gold naval tailcoat with white braided cords and brass buttons, tall black fore-and-aft hat with bright gold center stripe, oversized heroic mascot head with fierce angled brows, grinning teeth, white gloves, gold belt, and tall black boots).
- Public game-day photos from Vanderbilt Athletics and Vanderbilt News were used as private visual reference only and are not copied into the repo, assets, or textures.
- Same behavior as the Chancellor: 10% spawn roll once per play session/load (once playing), brief HUD toast hint when spawned nearby, strolls the sidewalk graph, and says a comedic line when approached.

## 2026-12-20 Professor NPCs
- Render-distance spawned NPCs (`src/systems/professors.ts` + pure state math in `src/npc/professorMath.ts`). Each professor stays mostly near their home building, occasionally walks to secondary department buildings or nearby campus spots, sits on nearby outdoor patio tables and benches, goes inside their building (visible inside buildings with walkable interiors such as Featheringill, Alumni Hall, Kirkland Hall, and Eskind), and shows a floating name and department tag overhead.
- On opening the repo to contributors, the original roster of real faculty names, ratings and likenesses was replaced with fictional professors.
- Owner override, 2026-12-22: use names and subject labels from Vanderbilt's Rate My Professors listings with at least three ratings. Treat the listings as a historical snapshot. Use Vanderbilt's program and department directories to map source subjects to in-game buildings and dialogue. Entries without a usable subject get general campus dialogue. Captions identify dialogue as fictional, and character appearances are procedural.
- For listings with at least 40 ratings and a matched public portrait, use the avatar's available options to approximate visible features. Store presets and source links in `src/npc/professorPortraits.ts`. Profiles without a matched portrait use their ID-seeded appearance.

## 2026-12-22 Character overhaul (docs/plans/character-overhaul.md)
- Close-up character detail shows only in cutscenes and direct interactions.
- Dialogue is text with synthesized Animal Crossing style peeps, no recorded voices.
- Friends see each other's facial acting only when nearby. Body build stays hidden in the menu.
- Crowd students are drawn at two levels, near (through 40 m) and far, and wear the full body only for a scene or while
  reacting to the player. Full skeletal animation baking is deferred.
- Cutscene camera moves and subtitles are deferred until the first quest.

## 2026-12-22 NPCs pass on campus news and events
Owner's call. An NPC you talk to may read a recent Vanderbilt Hustler headline, Vanderbilt News headline or public Anchor Link event title exactly as written, credited on the caption, even when it names a real person. This is an exception to "no real people" for those titles only. Hustler: sports, arts and campus life. Vanderbilt News: no health or politics. Events: public, confirmed, light categories. Grim words drop any of them (server/src/news.ts). Refreshed once a day by the relay.

## 2026-12-22 Centennial Park rebuild
- Asked for directly by the owner: real walkways, buildings, monuments and gardens, up to date, including the Taylor Swift Bench. Sources and positions: docs/centennial-park.md.
- Real people's names appear only on the plaques and map labels of landmarks that carry them in real life. Figures are stylized with no faces or likenesses, and there are still no real people as NPCs.
- The Civil War Memorial keeps Google Maps' plain name and is drawn without the rifle (no weapons).
- The Event Pavilion opened after our OSM snapshot, so it is added by tools/build/additions.ts under a made up way id. Delete that entry when the real way is in the data.
- The park keeps its five stunt ramps.

## 2026-12-22 Open to contributors
- The repo stays public. Private would give every contributor write access and, on a free account, no protection for `main`.
- Contributors work from forks with their own AI tools, starting at /contribute. The three maintainers approve everything (`.github/CODEOWNERS`).
- No open source license. Contributors grant the maintainers rights to their work (CONTRIBUTING.md, Terms).
- Only signed in players can chat, as decided on 2026-12-17. The relay had let guests through.

## 2026-12-22 Modeled windows
- Windows on fitted buildings move from the painted wall tile to geometry (`src/world/windowModels.ts`), one building at a time with `modeledWindows: true` on its massing. EBI, Warren, Moore and Kissam have it.
- One look for all of them: dark bronze frames, neutral glass with a reflecting sheet in every pane, and white roller shades that only come down from the top. Large windows are lit more often than small ones (`litLarge`).
- Rooms you can see into (Warren lounges, Kissam hall) use the same glass: neutral by day, always lit at night, and without a shade (`INTERIOR`).
- Two volumes that share a wall plane do not both put a window in the same place.
- Premade window types live in `shared/windowTypes.ts`. One named after a painted style replaces it, so a building keeps its own window sizes. The `new-windows` skill converts a building and adds the types it lacks.
- Owner's call: roller shades only where people live (`windowShades`: residential colleges and halls). Everywhere else the glass has none.
- Converting a building that only had painted windows makes it heavier, up close about five times its triangles. One with fitted windows stays about the same up close and gets lighter far away.
- Glass, panes, shades and night light are one atlas (`windowAtlas.ts`): a new kind of window is a row in `CONFIG.windowModels.atlas.glazing`. Each window picks its room by position, so what is lit stays the same every night.

## 2026-12-22 Lawn games
- Asked for directly by the user: 3 on 3 grass volleyball the player can join, with a football beside it (`src/systems/lawnGames.ts`, rules in `src/sim/volleySim.ts`, spots in `CONFIG.lawnGames.venues`).
- One set of games at a time, 8 people in all. The football goes on the lawn or the closest other one, and picnics keep off the marked grass.
- J starts them on the closest lawn or clears them away. They also start by themselves 15 to 45 s into a visit, then 45 s to 2 minutes after the last ones ended, on a different lawn each time where another is in reach, between 8:30 and 19:00, and last 5 to 9 minutes. One more than 600 m from the player packs up, so the next is near them.
- Good weather means clear or cloudy with no rain, fog or snow on the ground. The games end when it turns.
- Disc golf has Alumni Lawn to itself: starting a round clears any games there, and none start there until it ends. In its ring E is for the disc. As in the other sports, nobody can knock down or push someone who is playing, but the net still stops them.
- 2026-12-23, asked for by the user: while playing, the camera turns to the ball by itself (`ballGaze` in `src/sim/volleyView.ts`). It lets go for 0.8 s whenever the player moves the view, and stays off with Reduce camera motion on. While it steers, a hit goes deep and inside the lines, to the left or right corner with A or D held. Move the mouse and the hit goes where you look.
- The match uses the same bar over the hotbar as disc golf, basketball and field goals: one instruction at a time, a serve meter whose green part is exactly the powers that land in, and the score. Points are called on the bar, not in toasts.
- They replace the crowd's own decorative volleyball and frisbee on Alumni Lawn and Curry Field. Snowball fights there stay.
- Local to each player, like the crowd: friends online do not see your match. Sharing one match needs the relay.
- 2026-12-24: a ring at the south end of Alumni Lawn (`CONFIG.sportSpots.volleyball`) starts a match on its own court, with the ring at the end line so the player is in place to serve. It is hidden while playing. One match exists at a time, so starting there ends any other. Poses are in `src/player/volleyPose.ts`, with arms solved to where the ball is met. Serves have a toss, and a click waits up to 0.32 s for the ball to come to the hands.
- 2026-12-24, asked for by the user: a volleyball ring on every lawn with disc golf (`VOLLEY_RINGS` in `src/props/lawnVenues.ts`), and no separate map dot for a match that is on. Peabody lawn and the Great Lawn got courts for it, and the Wilson and Library courts moved a few meters, clear of the tee and the trees. (The rings moved off the disc golf lawns again, see Spread out sports below.)

## 2026-12-24 Spikeball
- Asked for by the user: 2 on 2 spikeball the player can join (`src/systems/spikeball.ts`, rules in `src/sim/spikeballSim.ts`, spots in `CONFIG.sportSpots.spikeball`).
- Asked for by the user later the same day: more spots. Six on campus (none on Alumni or Library Lawn, which would crowd volleyball and frisbee) and six in Centennial Park, four of them on the Great Lawn. A new spot is one line in the config, checked by `tests/unit/lawn-venues.test.ts`.
- There are always four people at each ring, in any weather and at any hour. E takes one's place.
- Serve down onto the net to the person opposite, with two tries. Up to three touches a side. Catching the rim or bouncing on the net twice loses the point. First to 11, win by 2. A server who wins the point keeps serving, to the other receiver.
- It uses the same bar over the hotbar as volleyball: one instruction at a time, a serve meter and the score.
- Local to each player: no networking.
- It replaces the decorative spikeball beside the volleyball court. Picnics keep off its grass.

## 2026-12-24 Frisbee catch
- Asked for by the user: join 3 to 6 students at `CONFIG.sportSpots.frisbee` and throw with disc golf's own arm, controls, physics and panel (`src/systems/frisbeeCatch.ts`). It replaces the decorative frisbee beside the volleyball court. Local only.

## 2026-12-24 Spread out sports
- Asked for by the user, who saw rings bunched on the map: every volleyball, frisbee catch and spikeball ring is at least `CONFIG.sportSpots.apartM` (70 m) from every other sport ring, checked by `tests/unit/sport-marks.test.ts`. Disc golf, basketball, field goals and the dash did not move.
- This replaces "a volleyball ring on every lawn with disc golf": only the Great Lawn holds both. Alumni, Wilson, Wyatt, Library and Peabody lawns have none; the other five rings are by the Parthenon, by the Croquet Cafe, in the west of Centennial Park, on the Scarritt-Bennett lawn and on the lawn by the Aertson. Each ring has its own court in `CONFIG.sportSpots.volleyball.courts`. The students' games keep their lawns.
- Frisbee catch moved from Wilson Lawn to the Kissam lawn and from Library Lawn to Centennial Park south of the Parthenon. The Greek Row spikeball ring is gone: its spikeball went to Centennial Park, which now has seven.

## 2026-12-24 Christmas tree
- Asked for by the user: a massive Christmas tree on Alumni Lawn like the one at Rockefeller Center, lit in color at night (`src/world/christmasTree.ts`, `CONFIG.christmasTree`). 28 m tall with about 4,700 bulbs, always there, on with the campus lamps.
- It stands on the south half of the lawn so the volleyball court, the disc golf targets and the spawn points stay where they are, checked by `tests/unit/christmas-tree.test.ts`.

## 2026-12-24 Ride types
- Asked for by the user: every bike and scooter rides its own way, two more scooters, and a way to pick the type. Numbers are in `CONFIG.bike`, `CONFIG.scooter`, `CONFIG.onewheel` and `CONFIG.rideTypes`, checked by `tests/unit/ride-types.test.ts`.
- City bike: 10 m/s, a bit of everything. Road bike: 13 m/s, the fastest on pavement, but grass more than halves it. Mountain bike: 9.5 m/s everywhere, hardly slowed by hills. Cruiser: rolls on the longest. BMX: the highest hop, spins in the air and lands without losing speed, backward after a half turn.
- Electric scooter: the quickest off the line. Kick scooter: pushed along by foot, 7.4 m/s at most, turns the tightest. Off-road scooter: 11 m/s on anything, the fastest ride on grass, wide turns and a rattle. The onewheel shares their slot.
- Grass slows a ride by its `offRoad` share, and snow counts as half grass. The throttle keeps its strength on grass, so every bank can still be climbed.
- Hold 2 or 5 to open the types, scroll to move through them, let go to take one. A tap on the key still gets on or off. The types only come up while the key is held. On a phone a tap on the slot gets on, and tapping it again shows the other types. The slot shows the type's icon, and its name comes up over the hotbar.
- The key gives the type last picked for the rest of the visit. It is not saved.
- Online, the scooter type travels in the byte the bike type already used, so the relay did not change. An older client sees a plain scooter.
- Asked for by the user: running (Shift) went from 8.25 to 7 m/s, so every ride beats it on pavement. People who chase the player went from 6.5 to 5.5 m/s at most, the same share, so they are still outrun. Track dash times set before this are faster than anyone can run now.

## 2026-12-26 Beer pong
- Asked for by the user: beer pong at the fraternity houses against someone run by the game, and a win sends you to Cook Out (`src/systems/beerPong.ts`, rules and ball in `src/sim/beerPong.ts`, poses in `src/player/pongPose.ts`, numbers in `CONFIG.beerPong`).
- Played on the tables the houses already had: SAE, ATO, Sigma Nu, Phi Psi and Kappa Sigma. Their places are in `shared/pongTables.ts`, which the building models and the game both read. The cups were part of the buildings and are now drawn by the game, so they can be taken away.
- Ten cups each, two throws a turn, both in gives the balls back, and cups are racked again as they run out. Look at a cup, hold click and let go in the green. The other player sinks about one throw in three.
- Every cup you drink makes you tipsier: the view sways, the walk rocks and the aim wanders. With Reduce camera motion on the view stays still. It wears off a little after leaving the table or reaching Cook Out.
- The winner drinks the last cup and passes out (`src/systems/passOut.ts`, numbers in `CONFIG.beerPong.passOut`). Asked for by the user: the eyes shut and open twice, the body tips over sideways and the camera rolls with it, the eyes shut, and the same two blinks open them again in a booth at Cook Out. The keys are off until then. With Reduce camera motion on it is a plain fade and the camera does not roll. The seats are in `shared/cookOutArrival.ts`, and the first free one is used. With no seat or no interior the player wakes up standing. Friends online see the player standing until they sit in the booth.
- Local to each player, like spikeball: friends online see you standing at the table, not the game.
