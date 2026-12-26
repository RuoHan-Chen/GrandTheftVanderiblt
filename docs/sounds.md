# Every sound in the game

What makes each sound, when you hear it and which slider controls it.
Sources and licenses are in [CREDITS.md](../CREDITS.md). Update this list when you add or remove a sound.

## How it works

- **Files** are in `public/assets/audio/` (long ambience loops) and `public/assets/audio/sfx/` (everything else), 5.8 MB in all.
- **Loading**: `src/core/recordings.ts` loads and plays them. `honk-*.ogg` means there are several takes and one is picked at random, with its pitch and loudness slightly off each time.
- **Without a file**: most sounds have a stand-in made in code, heard only when the file does not load. The exceptions are noted below.
- **Loudness**: `CONFIG.audio` in `src/core/config.ts`. `recorded` balances the recordings, `sport` holds the sport levels. The other gains mostly belong to the stand-ins.
- **Start**: browsers block sound until the first click or key press.
- **Silent when** the tab is hidden or the window loses focus. Pausing silences everything except the day and night ambience. Going indoors silences the ambience, the bell, dogs and event sounds.

## Sliders

Settings > Sound has a master volume and these (`src/core/mixer.ts`). Each multiplies the master.

| Key | Label | Controls |
|---|---|---|
| `ambience` | Nature and Broadway music | Campus birds and wind, night breeze, owls, and Broadway music |
| `steps` | Footsteps and leaves | Footsteps, rustling leaves |
| `web` | Web and air rush | Web shot, wind rush in the air |
| `impacts` | Punches and crashes | Punches, slaps, crashes, scrapes, tire squeal, meteors, every sport and lawn game |
| `horns` | Rides, engines and horns | Car horns, car engine, bike, scooter, onewheel |
| `helicopters` | Helicopters | Your helicopter and the ones passing over |
| `voices` | Voice peeps | Every spoken line |
| `crowd` | Bell, dogs and music | Tower bell, dogs, singers, leaf blower, party music |

## Footsteps

`src/systems/playerAudio.ts`, with the surface rules in `playerAudioMath.ts`. Running is faster, louder and a little higher.

| Surface | Where | Files |
|---|---|---|
| Grass | Lawns, fields, soil, and anything not listed | `step-L*.ogg`, `step-R*.ogg` |
| Concrete | Sidewalks, roads, plazas, built surfaces with no sound of their own | `stone-L*.ogg`, `stone-R*.ogg` |
| Brick | Brick and paver walks, brick floors | `brick-*.ogg` |
| Gravel | Pebble paving, gravel and rock beds | `gravel-*.ogg` |
| Wood | Wood floors, porches and decks | `wood-*.ogg` |
| Tile | Any indoor floor that is not wood, carpet, brick or concrete | `tile-*.ogg` |
| Carpet | Carpeted floors | `carpet-*.ogg` |
| Metal | Metal outdoors, such as roofs | `metal-*.ogg` |
| Mulch and litter | Mulch beds, leaf litter | `leaves-*.ogg` |
| Snow | Everywhere outdoors while snow lies | `snow-*.ogg` |
| Wet ground | A splash on top of the step, outdoors, once it is wet enough | `wet-*.ogg` |

Until a surface's files load, it sounds like concrete. The splash has no stand-in.

## Moving and fighting

`src/systems/playerAudio.ts`.

| Sound | When | Slider | Files |
|---|---|---|---|
| Leaves | At random within 16 m of a tree, louder closer. No stand-in | `steps` | `rustle-*.mp3` |
| Web shot | Each web you shoot. No stand-in | `web` | `thwip-*.mp3` |
| Wind rush | In the air or swinging above 8 m/s. No stand-in | `web` | `air.ogg` |
| Punch | A punch lands, you ride into someone, you get hit, a snowball hits | `impacts` | `punch-*.ogg` |
| Slap | A slap lands, a squirrel bites you | `impacts` | `slap-*.ogg` |

## Rides

| Sound | When | Slider | Files |
|---|---|---|---|
| Bike | Rolling. Louder and higher with speed, silent at a stop. No stand-in | `horns` | `ride-bike.ogg` |
| Scooter | Same | `horns` | `ride-scooter.ogg` |
| Onewheel | Same | `horns` | `ride-onewheel.ogg` |
| Car engine | Driving. Fades from the idle to the high rev recording as the revs climb | `horns` | `engine-idle.ogg`, `engine-rev.ogg` |
| Car horn | You press N in a car, or a stuck car honks within 70 m | `horns` | `honk-*.ogg` |
| Tire squeal | Skidding in a car | `impacts` | `tires.ogg` |
| Crash | A sudden stop in a car, or a hard landing on any ride | `impacts` | `crash-*.ogg` |
| Scrape | Sliding along a wall or curb in a car | `impacts` | `scrape-*.ogg` |
| Your helicopter | While you are in one, louder as the rotor spins up. No stand-in (`helicopter.ts`) | `helicopters` | `helicopter.mp3` |
| Passing helicopter | By day, from 1,100 m, full by 150 m. No stand-in (`skyTraffic.ts`) | `helicopters` | `helicopter.mp3` |

## Voices

Made in code, no files. `scheduleVoice` in `src/systems/playerAudio.ts` turns each spoken line into babble, heard within 18 m on the `voices` slider. The player, the Chancellor, Mr. C and students each have their own voice. It covers chat, passing students, conversations, the cafe staff, laughs and the face preview.

## Ambience

`src/systems/ambientAudio.ts`, outdoors only.

| Sound | When | Slider | Files |
|---|---|---|---|
| Club ambience | Outside Broadway venues, clearer near doors | `ambience` | Generated in code by `broadwayStreetMusic.ts` |
| Broadway two-step | Inside honky-tonks | `ambience` | Generated in code by `broadwayMusic.ts` |
| Birds and wind | Campus by day. No stand-in | `ambience` | `wind-birds.ogg`, `birds.ogg` |
| Night breeze | Night | `ambience` | `night.ogg` |
| Owls | Night, every 6 to 15 seconds, from a random side | `ambience` | `owl-*.ogg` |

## Campus

`src/systems/campusAudio.ts`, outdoors only.

| Sound | When | Slider | Files |
|---|---|---|---|
| Tower bell | On the hour from 8:00 to 22:00, and three strikes as weekday classes let out. Heard within 650 m of the tower | `crowd` | `bell.ogg` |
| Dogs | A dog chases a squirrel, or you as one, within 40 m | `crowd` | `bark-big-*.ogg`, `bark-small-*.ogg` |
| Singers | At the a cappella event, within 45 m | `crowd` | `singers.ogg` |
| Leaf blower | Near the worker using one, within 55 m | `crowd` | `blower.ogg` |
| Party music | Near a house party, within 80 m, as if through a wall | `crowd` | `party.ogg` |

## Sports and lawn games

All on the `impacts` slider. `src/systems/sportAudio.ts`, except the volleyball hit, which is in `playerAudio.ts`. Other players' shots, kicks and throws fade out by 60 m.

| Sound | When | Files |
|---|---|---|
| Volleyball and spikeball hit | Each touch, louder for a spike or smash | `volley-*.ogg` |
| Bounce | A basketball hits the floor, or someone catches your disc | `bounce-*.ogg` |
| Rim | A basketball hits the ring or pole | `rim-*.ogg` |
| Backboard | A basketball hits the board or a wall, or a disc hits a wall or chair | `board-*.ogg` |
| Net | A basketball goes in | `net-*.ogg` |
| Kick | A field goal kick | `kick-*.ogg` |
| Doink | A field goal hits the post | `doink.ogg` |
| Disc throw | Disc golf and frisbee | `whoosh-*.ogg` |
| Disc on grass | The disc skips off the ground | `turf-*.ogg` |
| Chains | The disc lands in a basket | `chains-*.ogg` |
| Trash can | The disc hits a bin. The squeak of whoever lives in it is made in code | `tin-*.ogg` |
| Chimes | A good field goal, a hit, the end of a round, a best score | Made in code |
| Fanfare | A perfect field goal | Made in code |
| Beer pong | The ball on the table, on a rim and in a cup, a gulp, an empty on the ground, and the win and lose tunes | Made in code |
| Pop | Something new appears on the lawn | Made in code |

A missed field goal is silent.

## Meteors

`src/systems/playerAudio.ts`, on the `impacts` slider.

| Sound | When | Files |
|---|---|---|
| Rumble | A meteor is falling toward you, brighter as it nears | `rumble.ogg` |
| Impact | It lands, louder closer | `boom.ogg` |

## No sound yet

- Drone, rain, doors, elevators, menus, other cars' engines, throwing a snowball.
- The cafe has voices only: no espresso machine, cup or sip.
- The title screen video is muted, and there is no background music.
- Crowd sounds (murmur, cheers, groans) were removed on purpose.
