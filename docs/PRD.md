# Vanderbilt Campus Game PRD

Dec 3, 2026 · @Vince Lin

## Overview

A browser, GTA-style open-world game set on a 1:1 recreation of Vanderbilt's campus: play a student on foot or hijack a scooter off another student, in first or third person, or run around as a squirrel, through a campus full of walking people.

**Pitch.** Open a link, spawn in front of Kirkland Hall, and wander a campus that looks and feels like the real one: red brick and limestone, big old trees, bell sounds, students crossing the lawn between classes. No install, and no account needed to play.

**Why build it.** It is a personal maker project that combines 3D web tech, environment art, and a recognizable place. It is also a strong portfolio piece and something other Vanderbilt students would actually share.

**Scope note.** The full campus is large (roughly 330 acres), so the plan is a vertical slice first (one polished area), then outward expansion. Everything below is written so the slice can ship alone.

## Goals, non-goals, and success metrics

The project succeeds if a Vanderbilt student recognizes the place within seconds and the game runs smoothly in a normal browser tab.

**Goals**

- Accurate layout and scale: streets, paths, lawns, and building footprints match the real campus.
- Recognizable landmarks with the right materials, proportions, and silhouettes.
- Three playable modes that feel distinct: student, scooter, squirrel.
- A living campus: pedestrians, time of day, ambient sound.
- Playable from a link on a laptop, with no install.

**Non-goals (for now)**

- Vanderbilt single sign-on. Accounts are covered in the Accounts section. Multiplayer stays a small friends lobby (up to 16 players), see DECISIONS.md and server/README.md.
- Building interiors, except maybe a few landmarks later.
- Mobile support.
- Photoreal streaming of Google 3D Tiles for anything the player touches.
- Any claim of official Vanderbilt affiliation.

**Success metrics**

| Metric | Target |
| --- | --- |
| Time from link click to playable | Under 15 seconds on broadband |
| Frame rate on a recent laptop | 60 fps (30 fps floor on integrated graphics) |
| Blind landmark test with Vanderbilt students | 8 of 10 landmarks recognized |
| Slice size | One full area, about 400 m by 400 m |
| Median session length | Over 5 minutes in friend playtests |

## Players and core experience

The core loop is free exploration: pick a mode, move through the campus, find places, and switch modes whenever you want. There are no fail states: getting caught by campus safety costs you the scooter and a few seconds, never a game over.

| Mode | Speed (approx.) | Feel | Unique mechanics |
| --- | --- | --- | --- |
| Student (walk, run) | 1.4 m/s walk, 4 m/s run | Grounded, human eye height | Sit on benches, open doors of a few landmarks later |
| Scooter | 5 to 7 m/s | Smooth, carves along paths | Can be hijacked from any rider, stays on paths and roads, bumps on curbs, bell sound |
| Squirrel | 6 to 8 m/s | Quick, low to the ground, playful | Climbs trees and walls, jumps between branches, finds acorns |

**Supporting experience**

- Time of day and weather toggle (morning, golden hour, night, light rain).
- Place discovery: the map shows "?" on a building until you have walked up to it, then its name. No separate log. The settings Profile tab counts places found alongside your other statistics.
- Photo mode: free camera, depth of field, hide the HUD.
- Optional goals later: acorn hunt as the squirrel, delivery route on the scooter.
- Multiplayer tag: invite a nearby player, punch to pass "it", stay inside the ring, on foot only. A round is one minute and whoever is "it" at the end loses; anyone leaving ends it.

**Camera.** Switch between first and third person at any time, third person by default, including while riding. Squirrel gets a lower, closer camera.

## Hijacking and campus chaos

The GTA-style hook is stealing scooters and getting away with it, played for slapstick comedy.

- **Hijack.** Walk up to a student riding a scooter, press the action key, and they stumble off while you take over. Parked scooters at racks can be taken without a scene.
- **Reactions.** The owner yells and chases on foot for a short time, bystanders gasp or film, and some call campus safety.
- **Heat.** A three step alert instead of wanted stars: noticed, reported, chased. Campus safety patrols on foot and in golf carts.
- **Escape.** Break line of sight, cut across lawns, duck into a building entrance, or climb a tree as the squirrel.
- **Consequences.** Getting caught returns the scooter and respawns you nearby. No death, no weapons, no injuries.
- **More vehicles later.** A flyable drone (decided), plus skateboards, bikes, golf carts, the campus shuttle.
- **Cameras.** Third person chase camera by default, first person handlebar view as an option.

**Tone and limits.** Comedy and chaos only, with no violence beyond a harmless shove. NPCs are generic characters, with the documented exceptions in [decisions.md](decisions.md) and Accounts.

**Technical impact.** NPCs need reactive states (flee, chase, witness, report), scooters need simple vehicle physics, and first person needs a handlebar and arms model plus tighter detail near the camera.

**Drone.** A flyable drone gives an aerial view of the whole campus, which is the most expensive camera in the game. Far chunks need a low-detail layer (simplified buildings, merged trees, impostors) and a height cap, and streaming must load by distance in all directions. Collision against buildings and trees stays simple (capsule against bounding volumes).

## Basketball

Every hoop on the map can be played, alone, on a laptop or a phone. Hoop positions are in `shared/basketballHoops.ts`: nine at fraternity and university houses, six in Fannie Mae Dees Park and one at the Rec Center.

- **Start and stop.** A gold halo lies in front of every hoop. E in it puts a ball in the player's hands. E again puts it down. Riding, flying, web swing, tag, going indoors or walking far away ends it too.
- **Shoot.** Face a hoop roughly and it is picked: a tag on it shows what the shot is worth. Hold the click (SHOOT on a phone) and a ring fills, to the right of the crosshair in third person and around it in first person. Let go in the green part and the ball goes in, from anywhere. Slightly off sometimes drops, further off misses short (early) or long (late). The green part is wide near the hoop and narrower all the way out to 100 m, on the run and in the air. All in `src/sim/shotMeter.ts`.
- **On fire.** Three baskets in a row light the ball and widen the green part until a miss.
- **Rebound.** Walking into the ball picks it up. E or a right click (FETCH on a phone) brings it back as soon as the shot has gone in or missed.
- **Leaderboard.** Most points in a row without a miss: two a basket, three from 6.75 m or more, times a multiplier that grows by one for every 5 m from the ring (x1 up close, x8 at 39 m, x20 at 99 m). The relay keeps the room's best of the week, starting over on Mondays at midnight in Nashville, and the top score ever. The map shows the week's. The score, the streak and how each shot went sit in a bar on top of the hotbar. A streak counts when it ends, by a miss or by putting the ball down. Stopping shows the final score, the best streak of the visit, over the week's board. The player's own best is also kept on their computer.
- **Reuse.** `src/sim/ballPhysics.ts` (ball, floor, ring, board) and `src/sim/hoopNet.ts` know nothing about the engine or the player, so a game with passing and several players can be built on them.
- **Sound.** The `basketballHit` event reports each touch and its speed.

## Features by priority

The MVP is one area with one mode working well, then modes and polish layered on.

| Priority | Feature |
| --- | --- |
| MVP | Terrain from lidar, paths and roads from OSM, extruded buildings, 5 to 8 hero landmarks, student walk and run, scooter riding and hijacking, first and third person cameras, basic NPC reactions, trees, basic sky and sun, 30 to 50 walking NPCs |
| v1 | Squirrel mode, tree climbing, campus safety chase system, time of day, ambient audio, crowd schedules, procedural facade generator for all campus buildings, place discovery on the map |
| v2 | Weather, night lighting, photo mode, more NPC variety, minimap, expand to the full campus |
| Later | A few building interiors, seasonal themes, multiplayer, mobile controls |

**Lectures.** Two classrooms in Featheringill Hall can be sat in on. In Lecture Hall 134 a video plays on the projection screen while you sit in one of its 120 chairs: R pauses, B starts over, comma and period change the volume, and getting up pauses it. Each player sees their own playback. Until a file is put in `public/lectures` the screen shows a waiting slide. Next door in 136 a made-up professor teaches a live class: walks, writes the chalkboard full, turns round and talks, on the wall clock, so everyone in the room sees the same moment. Rooms, videos and lessons are entries in `shared/lectures.ts`.

**Field goals at FirstBank Stadium.** A gold halo lies in front of the posts at each end of the field. Press E in it to tee up a ball. A needle sweeps left and right across a quarter circle and E or a click kicks: in the colored zone the kick is good, outside it goes wide, off the upright or short. The zone runs red, orange, yellow, green from the edge in, with a thin perfect line in the middle. Walk back as far as the other end line for a longer kick. The needle speeds up and the zone shrinks with distance, up to 70 yards. On a phone held upright the zone is 1.2 times wider. The posts are scored at their modeled size. Points for a kick are the distance in yards squared (up to 70) / 10, times 1, 2, 3, 5 or 10 for the color, times a stack that grows by 0.25 for each green in a row up to 3 (a perfect counts as two, any other color starts it over). A perfect also gets confetti. Leaving shows the final score, the points of that visit. Each room keeps everyone's best visit of the week, starting over on Mondays at midnight in Nashville like basketball, and the best visit ever. The map shows the week's, under the speed runs. The relay works the points out itself from the tee and the needle. The longest kick is saved in the browser. L or Esc stops. Other players see the ball too, see Sports in multiplayer.

**Disc golf.** Six courses: Alumni Lawn, the lawn west of Wilson Hall, the Commons lawn, the lawn by the library, the Peabody lawn by the Kennedy Center and the Great Lawn in Centennial Park. A gold halo on each starts it with E, alone, on a laptop or a phone. A target goes up 10 to 25 m away on open grass, under a beam of light: a chain basket, a giant donut to fly through, a trash can with a squirrel in it, a runaway office chair, or a teammate with their hands up who catches the disc. Aim with the view, hold the left button for power and let go to throw, A or D while holding to curve left or right, right click to cancel. While holding, a solid line shows the flight the throw will take, with a ring where it lands. The disc flies on real lift and drag: a hard throw turns right, a soft one fades left, and it skips, slides or rolls on landing. The disc flies back to the hand by itself, or sooner with E. On a phone THROW is held, dragging it aims and the stick curves. Nine targets make a round, and the nine, their order and their places are the same for everyone until midnight in Nashville. Every throw is made from the ring, and every course has the same targets at the same distances, so rounds compare fairly and share one board. A hit is worth the target's distance from the ring split over the throws taken. The map lists the room's best round of the day for the top three, and your own place below them; the quicker round wins a tie. The relay works out the points and the time. Alone, your best of the day is kept in the browser. L or walking well away from the tee stops; Esc only opens the menu. Other players see it all, see Sports in multiplayer.

**Beer pong.** Tables at five fraternity houses: SAE, ATO, Sigma Nu, Phi Psi and Kappa Sigma. E at a table plays the person waiting there. Ten cups each and two throws a turn: look at a cup, hold the left button for power and let go in the green. The ball bounces off the rims and the table, a sunk cup is drunk and tossed, and every cup makes the player tipsier. A loss offers a rematch. The winner finishes the table, blinks twice, topples over with eyes shut and wakes up in a booth at Cook Out, blinking again. L leaves at any time. Only the player sees the game.

**Sports in multiplayer.** Everyone within 150 m sees a player's ball, football or disc, the poses that go with it, the swinging net and the target they throw at, and hears it within 60 m, quieter with distance. A player tells the room only what changes (`src/net/sports.ts`): picked up, winding up, let go of with this speed, hit. That is about three small messages a shot. Every screen works out the flight itself with the same physics (`src/systems/remoteSports.ts`), drawn as far behind as the player's pose. The relay checks each message, drops a flood of them and keeps the last one of each player for whoever joins next. It does not score from them. Players on the same disc golf target share it on screen. Older games ignore the messages, and fake players do not play.

## World and content pipeline

The world is built from open data for layout and scale, then dressed with custom assets for recognizability. Google 3D Tiles are not used for anything walkable: the mesh is too bumpy for movement and its terms restrict baking it into a game.

**Data sources**

| Layer | Source | Notes |
| --- | --- | --- |
| Buildings, roads, paths, lawns | OpenStreetMap (Overpass API) | Footprints, some heights; credit OpenStreetMap contributors |
| Terrain | USGS 3DEP lidar DEM | Clean heightmap, so ground stays smooth |
| Trees | OSM tree points plus lidar canopy | Place species-style variants by size |
| Detail, heights, hero shapes | Own photos, plus Google Earth or Street View as private reference only | Never baked into assets |

**Building tiers**

1. **Hero landmarks (5 to 8 for MVP):** hand-modeled or photogrammetry-cleaned, textured from own photos. Examples: Kirkland Hall, Commons, Library, Sarratt.
2. **Generated buildings (everything else):** a procedural generator takes the OSM footprint plus per-building parameters and outputs walls, windows, roofs, and trim.
3. **Background buildings:** simple extrusions with a shared material.

**Procedural generator inputs.** Floor count and height, window grid spacing and size, window style, wall material (red brick, limestone, mixed), roof type and pitch, trim bands, towers and dormers. Parameters are extracted from photos once per building and stored in a JSON file.

**Photo capture workflow**

1. Take 10 to 15 photos per building: straight-on front, both corners, close-ups of windows, trim, and ground-floor details.
2. Extract the architectural rules (window grid, materials, roof) into the building's JSON.
3. Rectify facade photos into tileable brick, stone, and window textures.
4. For hero buildings, optionally run 100 to 300 photos through photogrammetry (RealityScan or Meshroom) and retopologize.
5. Check the result against the real building and adjust.

A 360 camera helps capture fast. Drone shots need campus permission first.

## Visual direction and realism

The target is stylized realism: believable light, materials, and trees, without chasing photoreal detail that a browser cannot afford.

Settings, Graphics, Style offers three looks. **Storybook** is the default. **Realistic** adds sharper light and shadows and aims for 60 fps. **Hyper** is the exception to the target above: it goes as close to photoreal as the browser allows, with photo scanned surfaces and physically based light, and has no frame rate target or draw budget. See [the Hyper plan](plans/hyper-realistic.md).

- **Trees and foliage (highest priority).** The campus is an arboretum, so tree density, canopy shadows, and wind movement matter more than building detail. Use a few tree models with variants, instanced heavily.
- **Lighting.** Real sun position by time of day, soft shadows, an HDRI sky, and baked ambient occlusion. Add light fog and warm golden hour as a signature look.
- **Materials.** PBR red brick, limestone trim, slate roofs, wet pavement, and grass with subtle variation. Textures come from own facade photos.
- **Clutter.** Benches, bike racks, lamp posts, signs, trash cans, and fallen leaves along paths.
- **Post-processing.** Mild bloom, tone mapping, ambient occlusion, and optional depth of field in photo mode.
- **Audio.** Birds, distant bells, footsteps by surface, and wind through trees.

**Art rule.** When realism and performance conflict, keep silhouettes, color, and lighting accurate and cut fine detail.

## People and crowds

People make the campus feel alive, so crowds are part of the MVP, not a late polish item.

- **Movement.** NPCs walk along a path graph built from OSM paths, using a navigation mesh (Recast) for avoidance. They pick destinations such as buildings, benches, and crosswalks.
- **Density.** 30 to 50 active NPCs near the player for MVP, scaling to a few hundred distributed across the map, with far NPCs simulated cheaply or hidden.
- **Schedule.** Busy at class change times (for example on the hour), quiet in between, sparse at night. Simple state machine: walk, sit, stand and talk, enter or exit a building.
- **Look.** 10 to 15 realistic human base models (3 LOD levels each) with color and clothing variants, mixing skin tones, backpacks, and seasonal clothes. Animations: walk, idle, sit, wave.
- **Rendering.** Thin instances so hundreds of people cost a handful of draw calls: jointed low-poly students at two distance levels (near through 40 m, far beyond), with a full skinned body only for scenes and direct moments with the player. Animation baking is deferred until profiling calls for it.
- **Reactions.** Squirrel mode: NPCs occasionally stop and point. Scooter mode: they step aside.

## Technical architecture

Babylon.js with TypeScript and Vite, statically hosted, with the world streamed in chunks so only the area near the player is in memory.

| Area | Choice |
| --- | --- |
| Engine | Babylon.js (WebGPU with WebGL2 fallback) |
| Language and build | TypeScript, Vite |
| Physics and collision | Havok for the player, simple invisible collision meshes for ground, paths, and stairs |
| Navigation | Recast navmesh for NPCs |
| Assets | glTF, meshopt or Draco compression, KTX2 textures |
| World streaming | Chunked tiles (about 100 m to 200 m), loaded by distance, with LODs |
| Offline data tools | Node or Python scripts: OSM fetch, lidar to heightmap, chunk baker, building generator |
| Hosting | Static host (Cloudflare Pages or similar) with CDN for assets |

**Key design decisions**

- Ground collision uses clean heightmap and flat path meshes, never the render mesh of buildings or trees.
- Repeated objects (trees, people, lamps, benches) use thin instances.
- Lighting is mostly baked, with one dynamic sun and a shadow map near the player that is drawn once and reused until the player walks on or the sun moves. Streetlights are baked into light maps at load.
- All world data is generated by scripts into a build folder, so the campus can be regenerated when rules change.

**Performance budgets**

| Item | Budget |
| --- | --- |
| Draw calls | Under 500 |
| Triangles on screen | Under 2 million |
| Initial download | Under 40 MB |
| Texture memory | Under 512 MB |
| NPCs animated near player | 50 |

## Legal, IP, and permissions

This is a fan project, so the rules below keep it clearly independent. Not legal advice; check with the university if it goes public.

- **No official affiliation.** State that it is an unofficial student project. The Vanderbilt V, logos and lettering are allowed (the V lives in `shared/veeMark.ts`). Do not use the seal or the Commodore mascot without permission.
- **Data licensing.** OpenStreetMap is open (ODbL), with required credit. USGS lidar is public domain. Google 3D Tiles and Street View may be used as private reference only, never copied into assets or textures.
- **Photos and textures.** Use only your own photos for textures and reconstruction. Photos from the university site, social media, or Google are copyrighted.
- **Capture rules.** Ask campus authorities before flying a drone. Avoid photographing identifiable people, and blur or skip interiors and restricted areas.
- **Third-party assets.** Track the license of every model, sound, and font (CC0, CC-BY, or purchased) in a credits file.
- **Public release.** Release is private, for friends only. If it ever goes public, a GTA-style premise using a real university's name carries more reputational risk than a plain explorer, so keep the tone comedic, use only generic NPCs (never real people), and contact Vanderbilt communications first.

## Roadmap and milestones

Each phase ends with a gate. Do not start the next phase until the gate is met. Timeframes assume part-time work and are rough.

1. **Phase 0, Prototype (1 to 2 weeks).** Babylon starter, third-person walker, flat terrain, OSM footprints extruded for a 400 m square around the center of campus. *Gate:* the layout is recognizable from above and walking feels good at 60 fps.
2. **Phase 1, Terrain and world data (2 to 3 weeks).** Lidar heightmap, paths and roads as flat meshes, trees placed from data, chunk streaming. *Gate:* walk across the slice with no jitter and stable memory.
3. **Phase 2, Hero landmarks and look (3 to 5 weeks).** 5 to 8 landmarks, first procedural generator, facade textures from own photos, sky, sun, and shadows. *Gate:* Vanderbilt friends recognize the slice in a blind screenshot test.
4. **Phase 3, People and modes (3 to 4 weeks).** NPC crowds with schedules, scooter, squirrel with tree climbing, ambient audio. *Gate:* all three modes are fun for 5 minutes without instructions.
5. **Phase 4, Polish and share (2 to 3 weeks).** Loading screen, performance pass, place discovery on the map, photo mode, credits, hosting. *Gate:* shareable link that runs on a typical student laptop.
6. **Phase 5, Expand.** Add areas outward from the slice, one chunk of campus at a time, driven by the generator.

## Building interiors (much later, Phase 6)

Interiors are out of scope until the outdoor game is fun, stable, and shared. They are a stretch goal, not part of the MVP, v1, or v2.

**Approach**

- **Separate interior cells.** Each building interior is its own small scene that loads when the player walks through a door, hidden behind a quick fade or door animation. The outdoor world is never rendered through windows.
- **Generic interiors first.** Procedural templates (corridors, classrooms, stairwells, restrooms, lobbies) for most buildings, so entering any door works without matching the real floor plan.
- **Landmark interiors by hand.** 3 to 5 public spaces built from own photos, such as a library atrium, a dining hall, or a lobby.
- **Indoor systems.** Baked lightmaps plus a few dynamic lights, a navmesh per interior, and portal links that tie each door to an interior spawn point and update NPC enter and exit states.
- **Scooter chaos indoors.** Allow scooters in hallways, since it fits the tone.

**Constraints**

- OSM has almost no indoor data, so interiors need an offline generator and hand work.
- Only public lobbies and study spaces are recreated. No dorms, labs, or restricted areas, and no photographing identifiable people.
- Each interior stays under about 50k triangles and loads one at a time to protect the outdoor performance budget.

**Gate.** One landmark interior and a handful of generic interiors work end to end (enter, move, NPCs inside, exit) with no frame rate drop in the outdoor world.

## Accounts

**Who can do what**

- **Guests** play without signing in. Their progress stays in the browser. They can chat under their nickname, with the same profanity filter and mute as everyone.
- **Accounts** need a vanderbilt.edu email address. They save to the server.
- **Admins** are accounts that have been granted abilities.

**Where.** Sign up and sign in open from the Profile tab in settings, in place of the settings panel with a Back button, and return there once signed in. A signed-in player has Log out there, and renames themselves in the Name box, which saves to the account on leaving it. The title screen has no account button.
**Chat log.** Guest lines are not recorded. The relay shows a signed-in player's line only after it is recorded in Supabase under a verified account: the account, its email, the name shown, the text and the time. The name on the line is the account's name, not one the browser claims. Lines are deleted after 30 days, players cannot read or change them, and the sign-up screen says chat is recorded. Name tags over heads are not verified or recorded.

**Sign-in.** To create an account the player enters a name (changeable later), a vanderbilt.edu address, and a password of at least 8 characters, then proves the address with a 6 digit emailed code. After that they sign in with email and password. A forgotten password is reset with another emailed code. The password is one made for the game: the screen tells players not to use their Vanderbilt password, and we never ask for a VUnetID. Supabase Auth stores passwords and creates the codes, and a database trigger rejects other email domains (compared in lowercase). Vanderbilt mail runs on Microsoft 365, so Google sign-in cannot prove the address. Sign in with Microsoft may be added later if Vanderbilt allows it.

**Email.** Supabase's built-in sender only reaches the project's own team, 2 emails an hour. Instead, custom SMTP sends from a Gmail account made for the game (smtp.gmail.com, port 465, app password). The limit starts at 30 an hour and can be raised. The email template sends the code, not a link. No domain is needed.

**Server.** Supabase (free plan) holds accounts, saves, permissions, and events (sign-ins and playtime). Row level security is on for every table: a player reads and writes only their own save and cannot change permissions. The service key and the app password never go in the repo or the browser. The multiplayer relay stays on the Cloudflare Worker and checks each player's Supabase login. A free project pauses after a quiet week, so a scheduled job queries the database to keep it awake.

**Saves.** Everything: settings, name, look, landmarks, squirrels, best scores, position, mode or vehicle, time of day, and later quests. The save is versioned so new sections can be added without losing old ones. The Profile tab shows places and golden squirrels as progress bars, plus time played, distance travelled, webs swung, people bonked, fender benders, top speed and highest point; all of these are kept on the account. Graphics settings stay per device. On first sign-in, browser progress merges into the account (combine discoveries, keep best scores). If a saved position is no longer safe, spawn on the nearest safe ground. Position is saved in the browser and, when signed in, in the account (the account's spot wins). Starting again after a car, bike or helicopter puts the player on foot on the closest open ground, and indoors puts them on the doorstep. When another player leaves, their avatar stays on as a wandering NPC (same look, name plate "Name (NPC)", strolling the sidewalks) until it is far from you, so nobody blinks out of the world.

**Permissions.** One flag per ability, starting with `flight` and `teleport`, plus `admin` to grant them. Flight currently works only in local development; on the live site the permission is what grants it, solo or multiplayer. Teleport is new (pick a spot on the world map). The server decides what an account holds and the relay takes names and permissions from the Supabase login. Movement runs in the browser, so a modified client can still cheat; the relay can only refuse to share it. The first admin is set directly in the database.

**My NPC.** An account holder can enter their own class schedule (building, days, start and end) and gets an NPC that walks it, using the game clock and today's real weekday. A real schedule shows where a person will be, so only the owner sees it unless they turn on sharing, and guests never see it. Nobody can make an NPC for someone else. The schedule can be imported instead of typed: a PDF printed from YES or text copied from it is read in the browser, each class's building is matched to a campus building and confirmed by the player, and only course, days, times and building are saved to the account (`class_schedule`, owner-only). A signed in player sees ADD NPC on the title screen (a guest sees nothing); the NPC is drawn in their character's current look, stands outside each class's building for the class time, walks to the next one when class lets out, and is not in the world outside class hours. It is drawn only on its owner's screen and never sent to the multiplayer room. ADD NPC opens a full screen planner: drop the schedule PDF (a loading screen while it is read), then a tab per weekday shows that day's route on the campus map with the day's classes listed on the right. Classes can be renamed, moved to other days, retimed by dragging on a day calendar or typing, and given a building by clicking it on the map. Edits save as they are made. The NPC's place is worked out from the clock and the saved classes, so a player who joins mid-class finds it beside that building. The world's clock is the real time in Nashville; an admin's time change ends when they leave. A player can also set where they live (a residential college or any building): the NPC then starts its day at home, walks to the first class and arrives a few minutes early, and walks home when the last class ends. Walks take as long as the route needs at a steady pace. MY NPC on the title screen reopens the planner at any time, and edits reach the NPC in the world as they are saved. Sharing is not built yet.

**Privacy.** A short notice lists what is stored. Players can delete their account and everything with it.

**Later.** Quests and other account features.

**Undecided.** Whether guests get automatic names in place of typed ones.

## Risks, open questions, and decisions

**Decisions made**

- Use OSM and lidar for the world, not Google 3D Tiles, for anything walkable.
- Use photos to derive building rules and textures, with hero landmarks done by hand or photogrammetry.
- Build one polished slice first, then expand.
- Engine: Babylon.js (decided).

**More decisions (from planning Q&A)**

- **Audience and release.** Private game for friends, not public. Solo project, no deadline, built for fun.
- **Platform.** Laptops only (desktop browsers).
- **Gameplay.** Sandbox first, missions added later. Tone is comedic.
- **Scope.** Main campus first, then extend to all of Vanderbilt.
- **Hero landmarks.** Zeppos, Roth, Carmichael, EBI, Kissam, Rand, Alumni Hall, and all other main campus buildings via the generator. Several are residential, so interiors stay generic and no private spaces are photographed.
- **Realism.** Realistic look guided by public photos of Vanderbilt as reference only. Own photos for textures come later, so early phases use generic materials.
- **NPCs.** Realistic-looking people actually walking around campus.
- **Vehicles.** Scooter (hijackable) and a flyable drone, first and third person for all.
- **Saves.** Guests save per browser; accounts also save to the server (see Accounts). Cookies are too small for this (about 4 KB), so use localStorage, which behaves the same way for players.

**Risks**

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Scope too large for one person | Project stalls | Vertical slice first, generator for non-hero buildings |
| Browser performance with trees and crowds | Low frame rate | Instancing, LODs, chunk streaming, strict budgets |
| OSM data gaps (heights, small paths) | Wrong layout | Hand-fix list, compare against satellite reference |
| Buildings look generic | Not recognizable | Prioritize landmarks, real facade textures, silhouette accuracy |
| Photo and data licensing issues | Takedown risk | Own photos only, credits file, no university branding |
| Squirrel climbing is hard to get right | Mode feels clunky | Prototype it early in a test scene |

**Open questions**

- [ ] What is the full name of EBI, and are there other main campus buildings beyond the list that should be hero landmarks?
- [ ] What are the first missions to add once the sandbox works (errands, deliveries, getting to class before the bell)?
- [ ] How do friends access it privately (unlisted link, password gate, or invite list)?
- [ ] Where do the realistic human models and animations come from (purchased packs, scans, or generated), and what is the budget?
- [ ] Drone vehicle: max altitude, speed, and battery or range limits, and does it stay inside campus bounds?
- [ ] What gets saved between visits (position, vehicle, time of day, discovered landmarks)?

## Implementation spec (for Claude Code)

This part turns the product plan above into build instructions. Give Claude Code this section plus the rest of the PRD for context, and hand it one phase at a time. Values marked "start value" are first guesses to tune by playtesting.

### 1. Pre-build checks

These decide whether the plan holds. Each should take under an hour, and Claude Code can script most of them.

- [ ] **Lidar coverage.** Query the USGS National Map (3DEP) for lidar point clouds and a 1 m DEM over the campus bounding box. Record the collection year and point density. Gate: a 1 m DEM exists. If not, fall back to the roughly 10 m DEM and flatten paths and roads by hand.
- [ ] **OSM completeness.** Run the Overpass query in section 5 and report counts of buildings, buildings with height or levels tags, footways, and trees. Gate: at least 90% of main campus buildings exist as footprints.
- [ ] **Bounding box.** Start with roughly 36.139 to 36.151 N and 86.812 to 86.794 W (about 1.3 km by 1.6 km), overlay it on a map, and adjust the edges so it covers main campus. Extend later for the rest of Vanderbilt.
- [ ] **Toolchain.** Confirm Node 20 or newer, Python 3, GDAL, and PDAL install, and that the target laptop's browser supports WebGL2 and WebGPU.
- [ ] **Baseline performance.** Render an empty Babylon scene with 1,000 instanced boxes on the real laptop and record fps and GPU, so every later budget has a reference.
- [ ] **Licenses.** Create CREDITS.md and confirm each planned asset source in section 9 allows use in a private game.

### 2. Project setup and repo structure

**Stack.** TypeScript (strict), Vite, Babylon.js (`@babylonjs/core`, `@babylonjs/loaders`, `@babylonjs/havok`, and `@babylonjs/inspector` as a dev tool), `recast-navigation-js` for navigation meshes, Vitest for unit tests, Playwright for screenshots. Offline pipeline scripts are TypeScript run with `tsx`, except lidar processing, which is Python (GDAL, PDAL, rasterio). Claude Code should check current package names and docs before installing, then pin exact versions in `package.json` and note them in CLAUDE.md.

```
vandy-game/
  CLAUDE.md
  CREDITS.md
  package.json  vite.config.ts  tsconfig.json
  shared/              types and math used by both game and tools
  src/
    main.ts            engine and scene setup
    core/              game loop, input, config, save, events
    world/             chunk manager, terrain, buildings, trees, props
    player/            walker and squirrel controllers, cameras
    vehicles/          scooter, drone, shared vehicle physics
    npc/               crowd, pathing, schedules, reactions
    systems/           heat, hijack, time of day, audio
    ui/                HUD, pause menu, debug overlay
  tools/               offline pipeline, never shipped
    fetch/             OSM and lidar download
    build/             heightmaps, chunks, buildings, trees, path graph
    python/            lidar to DEM, DSM, CHM scripts
  data/                source data and local caches
  public/
    world/             generated campus runtime files
    assets/            models, textures, audio
  tests/
    unit/
    e2e/               Playwright screenshot scripts
  docs/                decisions.md and a copy of this PRD
```

**Rule.** `src` never imports from `tools`. Both import from `shared`.

### 3. CLAUDE.md (put this in the repo root)

```markdown
# Vanderbilt Campus Game

Browser open-world game, GTA-style comedy, on a 1:1 Vanderbilt campus.
Private, friends only, laptops only. Solo dev. Full product spec is in
docs/PRD.md.

## Commands
- npm run dev: start the Vite dev server
- npm run build: type check and production build
- npm test: unit tests (Vitest)
- npm run e2e: Playwright screenshots into tests/e2e/out
- npm run data:osm, data:lidar, build:world, data:validate: offline pipeline

## Conventions
- TypeScript strict, no any. One system per file.
- Math and generation code is pure functions so it can be unit tested.
- Units are meters and seconds. Axes: +x east, +y up, +z north.
  Yaw 0 faces north, positive turns clockwise toward east.
- All tunable numbers live in src/core/config.ts, never inline.
- src must not import from tools. Shared types and math live in shared/.
- Use thin instances for anything repeated (trees, people, lamps, benches).
- `public/world/` and `data/` are ignored except for the campus files listed
  in [Campus data](campus-data.md).
- Every asset needs an entry in CREDITS.md with source and license.
- Do not add a dependency without saying why in the commit message.

## Working agreement
- Work one task at a time from the PRD task list. Do not start the next task
  or phase until the acceptance test passes.
- Before saying a task is done: run npm test, run npm run build, run
  npm run e2e, and look at the screenshots.
- Frame rate cannot be judged in headless Chrome. Ask the user to run the
  perf check on the real laptop and report the numbers.
- Small commits, one per task, with clear messages.
- If data is missing or a decision is not in the PRD, stop and ask.
- Tone is comedic. No weapons or injuries. See [decisions.md](decisions.md) for the professor roster exception to the generic NPC rule.
- Do not use em dashes in code comments, docs, or commit messages.

## Budgets
Draw calls under 500. Triangles on screen under 2M. Initial download under
40 MB. Texture memory under 512 MB. 60 fps on the user's laptop, 30 fps floor.
```

### 4. World coordinates and chunking

Every script and system depends on these rules, so they are fixed up front.

- **Origin.** Near Kirkland Hall, about 36.1447 N, 86.8027 W (confirm on a map). This point is world (0, 0, 0).
- **Projection.** UTM zone 16N (EPSG:32616). Convert lat and long with proj4 (Node) or pyproj (Python), then subtract the origin's easting and northing. Local error at campus scale is negligible.
- **Axes and units.** Meters. +x east, +y up, +z north (this matches Babylon's left-handed, Y-up system). Yaw 0 faces north and increases clockwise.
- **Elevation.** Lidar elevations are meters above sea level. Subtract the origin's ground elevation so the origin ground is y = 0.
- **Chunks.** 128 m squares. Chunk id is (floor(x / 128), floor(z / 128)), and negative ids are allowed. A chunk's local origin is its south-west corner. Files are named `chunk_{cx}_{cz}`.
- **Terrain grid.** 2 m spacing, 65 by 65 vertices per chunk with shared edges. Heights are stored as Uint16 in 1 cm steps above a per-chunk minimum.
- **Streaming.** Full detail within 3 chunks (about 384 m) of the player, unload beyond 4 for hysteresis. Load at most 2 chunks per frame, parse in a web worker, and build meshes over several frames to avoid hitches.
- **Far layer for the drone.** A simplified LOD1 chunk (merged buildings, flat ground tint, no trees) out to about 1.5 km, loaded at low priority.
- **Precision.** Float32 is fine within about 3 km of the origin, so no floating origin is needed for all of Vanderbilt.

### 5. Data pipeline

All scripts cache raw downloads in `data/` and are safe to re-run. Be polite to public APIs: fetch once, cache, never loop requests.

**Step 1: OSM fetch** (`npm run data:osm`). One Overpass request for the bounding box (S, W, N, E), saved as `data/osm/campus.json`.

```
[out:json][timeout:180];
(
  way["building"](S,W,N,E);
  way["highway"~"footway|path|pedestrian|steps|service|residential|tertiary|secondary|primary|cycleway|living_street"](S,W,N,E);
  way["leisure"~"park|pitch|garden|playground"](S,W,N,E);
  way["landuse"~"grass|forest|recreation_ground|meadow"](S,W,N,E);
  way["barrier"~"wall|fence|retaining_wall"](S,W,N,E);
  node["natural"="tree"](S,W,N,E);
  node["entrance"](S,W,N,E);
  node["amenity"~"bench|bicycle_parking|waste_basket"](S,W,N,E);
  node["highway"="street_lamp"](S,W,N,E);
);
out geom;
```

**Step 2: Lidar** (`npm run data:lidar`, Python). Find 3DEP products for the bounding box through the National Map API, then:

1. Download the 1 m DEM tiles and mosaic them with GDAL.
2. From the point cloud, build a DSM (first returns) and a DTM (ground class 2), then CHM = DSM minus DTM.
3. Detect trees as local maxima of the CHM (window about 3 m, height above 3 m) and write `data/lidar/trees.json` with x, z, height, and crown radius.
4. For each OSM building, estimate roof height as DSM minus DTM sampled inside the footprint, and write it as `heightEstimate`.

**Step 3: Build the world** (`npm run build:world`).

1. Convert all coordinates to local meters (section 4).
2. Cut terrain into 128 m chunks with 2 m height grids.
3. Flatten terrain under paths and roads: blend heights toward the path's smoothed centerline height so walking surfaces stay smooth.
4. Build path and road meshes by buffering centerlines. Widths (start values): footway 2.5 m, path 1.5 m, pedestrian 4 m, service 4 m, residential 6 m, tertiary and above 7 m. Roads get 0.15 m curbs, and `steps` get real stair geometry.
5. Write a ground splat map per chunk (road, sidewalk, grass, dirt) from OSM landuse and leisure tags.
6. Write a building JSON for each building (section 6), with defaults when tags are missing: 3 floors at 3.5 m, red brick, flat roof.
7. Write tree, bench, lamp, and bike rack instance lists per chunk. Prefer lidar trees over OSM tree points, and merge duplicates within 2 m.
8. Build the walkable path graph (section 6) from footways, crossings, and building entrances.
9. Write `public/world/world.json` and the chunk files.

**Step 4: Validate** (`npm run data:validate`). Print a report: chunk count, buildings per chunk, buildings with no height data, trees per chunk, disconnected path graph pieces, and any building footprints that overlap. Fail on errors, warn on gaps.

Credit OpenStreetMap contributors (ODbL) in the in-game credits screen and CREDITS.md.

### 6. Data schemas

**world.json** (start of the world manifest)

```json
{
  "version": 1,
  "origin": { "lat": 36.1447, "lon": -86.8027, "utmZone": "16N", "easting": 0, "northing": 0, "elevation": 0 },
  "chunkSize": 128,
  "terrainSpacing": 2,
  "chunks": [
    { "cx": 0, "cz": 0, "terrain": "chunk_0_0.terrain.bin", "buildings": "chunk_0_0.buildings.json", "instances": "chunk_0_0.instances.json" }
  ]
}
```

The script fills in easting, northing, and elevation from the real origin.

**Building** (one entry in a chunk's buildings file)

```json
{
  "id": "way/123456",
  "name": "Rand Hall",
  "tier": "hero",
  "footprint": [[12.0, 40.5], [30.2, 40.5], [30.2, 62.0], [12.0, 62.0]],
  "baseY": 0.0,
  "heightEstimate": 18.5,
  "floors": 4,
  "floorHeight": 3.6,
  "walls": { "material": "brick_red", "trimMaterial": "limestone", "trimBands": [1, 4] },
  "windows": { "spacing": 2.4, "width": 1.1, "height": 1.7, "sillHeight": 0.9, "style": "double_hung" },
  "roof": { "type": "hip", "pitchDeg": 30, "material": "slate" },
  "features": [{ "type": "tower", "at": [20.0, 50.0], "height": 12.0 }],
  "entrances": [[21.0, 40.5, 0]],
  "residential": false
}
```

`tier` is `hero`, `generated`, or `background`. Hero buildings may also point to a hand-made glTF file. Footprints are counter-clockwise in local meters.

**Path graph** (`paths.json`)

```json
{
  "nodes": [{ "id": 0, "x": 12.5, "z": -40.2, "kind": "junction" }],
  "edges": [{ "a": 0, "b": 1, "width": 2.5, "surface": "sidewalk", "oneWay": false }],
  "entrances": [{ "node": 4, "building": "way/123456" }]
}
```

**NPC schedule** (`npc-schedule.json`)

```json
{
  "archetypes": [
    { "id": "student", "weight": 0.85, "walkSpeed": 1.6, "likes": ["walk", "sit", "talk"] },
    { "id": "scooter_rider", "weight": 0.1, "likes": ["ride"] },
    { "id": "staff", "weight": 0.05, "walkSpeed": 1.4, "likes": ["walk"] }
  ],
  "density": { "peak": 1.0, "offPeak": 0.3, "night": 0.05 },
  "peakWindows": [[50, 10]]
}
```

`peakWindows` are minute-of-hour ranges, so peaks run from :50 to :10 every hour for the MVP. Replace with Vanderbilt's real class-change times later.

### 7. Controls and game feel

All numbers are start values and live in `src/core/config.ts`.

**Controls**

| Action | Key |
| --- | --- |
| Move | W A S D |
| Look | Mouse |
| Sprint | Shift |
| Jump (drone: ascend) | Space |
| Drone descend | Ctrl |
| Interact, enter or exit vehicle, hijack (hold 0.6 s) | E |
| Toggle first and third person | V |
| Scooter bell | B |
| Pause menu | Esc |
| Debug overlay | F3 |
| Free camera (debug) | F4 |
| Swap character or spawn vehicle (debug menu) | Tab |
| Map, photo mode (later) | M, P |

**Movement and camera**

| Mode | Parameter | Start value |
| --- | --- | --- |
| Student | Run (default), walk (Left Alt toggles), sprint (Shift), slide (X) | 5.5 m/s, 2.0 m/s, 7 m/s; a stop is quicker than a start, turning around quicker still; slide gains speed downhill, bleeds uphill and flat, and keeps speed on a jump |
| Student | Jump height, step height, slope limit | 0.6 m tap to 1.3 m held, 0.35 m, 40 degrees; hang at the apex, faster fall, 30 m/s terminal; a hard landing rolls; auto mantle and bench vault |
| Student | Capsule radius, height, eye height | 0.35 m, 1.75 m, 1.65 m |
| Scooter | Max speed, acceleration, braking | 8 m/s, 5 m/s squared, 10 m/s squared |
| Scooter | Lean, curb bump threshold | Visual lean into turns, 0.15 m |
| Squirrel | Run, jump (height and distance) | 7 m/s, 1.5 m and 3 m |
| Squirrel | Tree climb speed, eye height | 3 m/s on any trunk, 0.25 m |
| Drone | Max speed, vertical speed, max altitude | 14 m/s, 5 m/s, 120 m above ground |
| Drone | Collision | Sphere radius 0.4 m against buildings, trees, and ground |
| Cameras | Third person distance | Student 3.8 m, squirrel 1.8 m, scooter 4.5 m, drone 6.0 m |
| Cameras | Pitch limits, field of view | -60 to +70 degrees, 62 (third) and 80 (first) |
| Cameras | Behavior | Trailing spring arm, right or left shoulder offset (U swaps), wall snap-in with smooth ease-out, auto-recenter on rides, 0.2 s view blend, reduce-motion toggle |

**Time.** One full day cycle takes 24 real minutes. The game starts at about 4 PM for golden hour. The sun position drives lighting, and a time slider is in the debug menu.

### 8. NPC, hijack, and heat systems

**NPC state machine.** Each NPC is in exactly one state: `Idle`, `Walk`, `Sit`, `Talk`, `EnterBuilding`, `Ride` (scooter riders only), `Witness`, `Flee`, `Chase`, and `Report`. The planned route comes from the path graph (section 6) with simple steering for avoiding other people. A full navmesh is only added later for open lawns.

**Crowd levels of detail**

| Distance from player | Behavior |
| --- | --- |
| Under 80 m | Full skeletal animation, avoidance, reactions, up to 50 NPCs |
| 80 to 250 m | Reduced animation rate, simple steering, no reactions |
| Over 250 m | Position only along the path graph, drawn as low-detail or hidden |

Target population is about 300 NPCs across the loaded area, scaled by the time of day density in the schedule file. Spawn and despawn out of sight, never in front of the player.

**Hijack**

- The player must be within 1.5 m of a scooter that is parked or ridden. Holding E for 0.6 s starts the hijack, with a progress ring.
- A ridden scooter's rider stumbles for 1.2 s (animation, small shove, no damage), then goes to `Chase`: runs after the player at 4.5 m/s for up to 8 s, then gives up and goes to `Report`.
- Parked scooters can be taken with no stumble and a smaller reaction.

**Heat (the wanted level)**

| Level | Trigger | What happens |
| --- | --- | --- |
| 0 Clear | Default | Normal behavior |
| 1 Noticed | A witness within 20 m and line of sight sees a hijack | Witnesses gasp, film, and point. Decays after 10 s without being seen |
| 2 Reported | A witness finishes a 5 s call | Campus safety is dispatched from the nearest road, about 150 m away |
| 3 Chased | Safety sees the player | A golf cart pursues at 7 m/s and safety officers on foot at 4 m/s |

- **Escape.** Break line of sight for 10 s to lose one level. Cutting across lawns, using stairs, and climbing a tree as the squirrel all work. Interiors count as hiding places once they exist.
- **Busted.** If safety stays within 1.5 m for 1.5 s, fade to black, return the scooter to where it was stolen, respawn the player on the nearest sidewalk, and reset heat to 0. No death, no weapons, no injuries.
- **Tone.** Reactions are comedic: exaggerated shouting, flailing, and dropped coffee. NPCs stay generic and never resemble real people.

**Save data (localStorage, key `vandy-game-save-v1`).** Player position, current mode and vehicle, time of day, discovered landmarks, settings (sensitivity, volume, view). Save every 30 s and on tab hide. If the save is missing or its version is wrong, start fresh and never crash.

### 9. Asset sourcing

Claude Code can write code and tooling, but it cannot make realistic art. Every asset needs a source, and licenses must be checked on each download, since licenses change and vary per item. Log everything in CREDITS.md.

| Asset | Where to start | Notes |
| --- | --- | --- |
| Sky and lighting (HDRIs) | Poly Haven | CC0 |
| Ground, brick, stone, roof textures | Poly Haven, ambientCG | CC0. Swap in own facade photos later |
| Trees and plants | Poly Haven, Quaternius, Sketchfab (CC0 or CC-BY only) | Needs LOD versions and billboard impostors. Paid tree tools are an option later |
| NPC characters and animation | Mixamo (characters, animations, auto-rigging) as the starting point | Realistic and diverse crowds are the biggest asset gap. Plan: placeholders first, then upgrade with purchased scanned humans or generated and rigged models, checking each license |
| Scooter, drone, golf cart | Sketchfab (CC0 or CC-BY), Quaternius | Low poly is fine, since they are seen small and fast |
| Props (benches, lamps, bike racks, signs) | Kenney, Quaternius, Poly Haven | Prefer CC0 |
| Sound (birds, wind, footsteps, crowd, bells) | Freesound (CC0 filter), Sonniss free bundles | Check per-sound license |
| Hero building models | Own hand modeling plus own photos | Public photos of Vanderbilt are reference only, never textures |

**Technical asset rules.** Models are glTF (`.glb`) compressed with meshopt, textures are KTX2, and every repeated object has at least 2 LODs. Keep character meshes under about 15k triangles at LOD0 and trees under about 8k.

### 10. Verification and debug tools

Claude Code cannot see frame rate on your laptop, so verification is split between automated checks and a few manual numbers.

- **Debug overlay (F3).** Shows fps, frame time, draw calls, triangles, texture memory estimate, active NPCs, loaded chunks, player position in local meters and lat/long, current chunk id, and heat level. Use Babylon's `SceneInstrumentation` for the numbers.
- **Unit tests (Vitest).** Coordinate conversions, chunk id math, building geometry generation, path graph building, heat level transitions, save and load.
- **Screenshot tests (Playwright).** A script moves the camera to named preset views (aerial of campus, ground view of a landmark, scooter view) and saves PNGs to `tests/e2e/out`. Claude Code looks at these to check layout and appearance. Headless Chrome renders on the GPU (Vulkan on the Linux dev server, Metal on a Mac; `E2E_RENDER=software` forces SwiftShader), but headless frame rates still do not predict the laptop, so these checks are for correctness, not speed.
- **Perf check on the real laptop.** A `?perf=1` URL parameter runs a scripted 60 second camera path through the campus and prints average fps, 1% low fps, peak draw calls, and peak memory to the page. The user runs it and pastes the numbers back.
- **Data validation.** `npm run data:validate` (section 5) runs in CI-style before any build.
- **Error handling.** A missing chunk or asset logs a warning and shows a placeholder, never a blank screen or crash.

### 11. Task breakdown and acceptance tests

Each task is one commit. Do not start a task until the previous one's acceptance test passes. Phases match the roadmap above.

**Phase 0: Prototype**

- [x] **P0-1 Scaffold.** Vite, TypeScript, Babylon scene with flat ground, sky, and render loop. *Done when* `npm run dev` shows the scene, `npm run build` passes, and `npm test` runs.
- [x] **P0-2 Coordinates module.** lat/long to local meters and back, plus chunk id helpers, in `shared/`. *Done when* tests show 5 known campus points land within 0.5 m of reference values and round trips are under 1 cm.
- [x] **P0-3 OSM fetch.** The script and cache from section 5, plus a report of counts. *Done when* `data/osm/campus.json` exists and the report prints.
- [x] **P0-4 Building extrusion.** Footprints become meshes using height tags or the default. *Done when* an aerial screenshot shows the main quad layout recognizable against a map.
- [x] **P0-5 Walker controller.** WASD, mouse look, sprint, jump, third person camera, capsule collision against ground and buildings. *Done when* you can walk 400 m with no clipping through walls, and the perf check shows 60 fps on your laptop.
- [x] **P0-6 View toggle.** V switches first and third person with a 0.2 s blend. *Done when* there is no camera pop.
- [x] **P0-7 Debug overlay.** The F3 overlay from section 10. *Done when* all listed values display.
- [x] **P0-8 Screenshot harness.** Playwright preset views. *Done when* `npm run e2e` produces the PNGs.

**Gate:** the layout is recognizable from above and walking feels good at 60 fps.

**Phase 1: Terrain and world data**

- [x] **P1-1 Lidar pipeline.** DEM, DSM, CHM, trees, building height estimates. *Done when* `trees.json` and heights exist and the validate report is clean.
- [ ] **P1-2 Terrain chunks.** Height grids with path flattening. *Done when* walking on paths has no bumps and slopes match reality in screenshots.
- [ ] **P1-3 Paths, roads, and ground materials.** Buffered meshes with curbs, stairs, and a splat map. *Done when* sidewalks, roads, and lawns are visually distinct.
- [x] **P1-4 Chunk streaming.** Load and unload by distance in a worker, with hysteresis. *Done when* walking across the whole slice causes no hitches over 50 ms and memory stays flat.
- [ ] **P1-5 Trees and props.** Instanced trees from lidar plus OSM benches, lamps, and racks, with LODs. *Done when* tree density looks like the real campus and fps holds.
- [ ] **P1-6 Save system.** localStorage save and load from section 8. *Done when* reloading puts you back where you were.

**Gate:** walk across the slice with no jitter and stable memory.

**Phase 2: Look**

- [ ] **P2-1 Lighting.** Sun by time of day, shadows, HDRI sky, fog, post-processing.
- [ ] **P2-2 Building generator v1.** Walls, windows, roofs, and trim from building JSON. *Done when* any `generated` building renders with plausible windows and roofs.
- [ ] **P2-3 Hero buildings.** Zeppos, Roth, Carmichael, EBI, Kissam, Rand, and Alumni first, using public photos for reference and your own photos when available.
- [ ] **P2-4 Materials.** PBR brick, limestone, and slate with facade textures from your photos.

**Gate:** Vanderbilt friends recognize the slice in a blind screenshot test.

**Phase 3: People and modes**

- [ ] **P3-1 Crowd system.** Path graph walking, schedules, level of detail, and instancing. *Done when* 50 NPCs animate near you at 60 fps.
- [ ] **P3-2 Scooter and hijack.** Vehicle physics and the hijack flow from section 8.
- [ ] **P3-3 Heat and campus safety.** Witness, report, chase, escape, and busted.
- [ ] **P3-4 Squirrel.** Controller, tree climbing, and low camera.
- [ ] **P3-5 Drone.** Flight, far LOD layer, and streaming for the aerial view.
- [ ] **P3-6 Audio.** Ambient birds, wind, footsteps, and bells.

**Gate:** all modes are fun for 5 minutes without instructions.

**Phase 4: Polish and share**

- [ ] **P4-1 Loading screen and performance pass.**
  - Title screen: a looping video rendered offline at full detail (`node tools/title-video/record.mjs`, needs a dev server and ffmpeg). Re-record when the campus changes enough to notice. The menu shows at once, and Play waits for the world to load.
- [ ] **P4-2 Place discovery on the map, credits screen, and settings menu.**
- [ ] **P4-3 Private hosting.** Suggested: Cloudflare Pages with Cloudflare Access (an allowlist of friends' emails), or any static host with basic auth. No public indexing, and add a noindex tag.

**Gate:** a shareable private link that runs on a typical student laptop.

**Accounts track**

- [ ] **A-1 Supabase and Gmail.** Create the project, the game's Gmail account, and custom SMTP. *Done when* a code reaches a vanderbilt.edu inbox, not junk.
- [ ] **A-2 Sign in and sign out.** *Done when* only vanderbilt.edu addresses can make an account, a new account needs the emailed code, sign in and password reset work, the session survives a reload, and guests play as before.
- [ ] **A-3 Cloud saves.** *Done when* signing in on a second laptop puts you where you were with your progress, and guest progress merges without loss.
- [ ] **A-4 Accounts in multiplayer.** *Done when* the relay shows the account's name, ignores an account name or permission claimed by the browser, and filters chat from guests.
- [ ] **A-5 Permissions and admin page.** Flight and teleport. *Done when* granting and revoking works, and guests and ordinary accounts have neither.
- [ ] **A-6 My NPC.** *Done when* an entered schedule drives an NPC between buildings, hidden from others unless shared.

**Phase 5: Expand.** Add areas outward from the main campus (rest of Vanderbilt), one chunk region at a time, using the generator. Then missions, then interiors (Phase 6).

### 12. How to hand this to Claude Code

1. Create the repo folder and copy this PRD into `docs/PRD.md` and the CLAUDE.md block from section 3 into the repo root.
2. Start Claude Code in that folder and give it the starter prompt below.
3. Run section 1 (pre-build checks) before anything else, and tell Claude Code the results.
4. Then give it one task at a time (P0-1, P0-2, and so on). After each, check the screenshots and the perf numbers yourself before moving on.
5. When a task changes a decision (for example a different bounding box or a new speed), update this PRD so it stays the source of truth.

```markdown
Read CLAUDE.md and docs/PRD.md fully, especially the Implementation spec.
We are building the Vanderbilt campus game. Do not write game code yet.

1. Run the pre-build checks in section 1 using scripts, and report the results
   (lidar coverage, OSM counts, toolchain, and anything that fails).
2. Propose any changes to the plan that the results require.
3. Then wait for me to say go, and start with task P0-1 only.

If anything in the PRD is unclear or missing, ask me before guessing.
```

**Known weak spots to expect.** Realistic NPC models and trees will need manual sourcing (section 9), photo-based facade work waits on your photos, and the far LOD layer for the drone is the hardest streaming problem, so test it early in Phase 1 even in rough form.
