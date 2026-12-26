# Lower Broadway

Downtown Nashville's bar strip, from 1st Avenue up to 8th. It is a second detailed area in the open city (open-city.md), at its true place
2.3 km north-east of campus. Ride the shuttle from the bus at Kirkland Circle, or back from the stop at Fifth + Broadway.

Read in December 2026. What was open and closed is as of 24 December 2026.

## How it is built

| Part | File |
|---|---|
| Street frame: u down Broadway to the river, w right of the middle line | `shared/broadway/frame.ts` |
| Every storefront, as walls, windows, doors, trim and signs | `shared/broadway/north.ts`, `south.ts`, `west.ts` (words in `kit.ts`) |
| Sets a front on the sloping sidewalk, cuts doors and windows free | `shared/broadway/slope.ts`, `tidy.ts` |
| Storefront to building fit | `shared/broadway/compile.ts` |
| Awnings, cornices, roof decks | `src/world/broadwayTrim.ts` |
| Signs by day and lit at night | `src/world/broadwaySigns.ts`, `broadwaySignArt.ts` |
| Lanterns, bollards, carts, food trucks, river wall | `shared/broadway/street.ts`, `src/world/broadwayStreet.ts` |
| Pedestrian bridge | `BRIDGE` in `street.ts`, `bridgeMesh` in `broadwayStreet.ts` |
| Inside Casa Rosa, with its roof deck and bar | `shared/casaRosaPlan.ts`, `src/world/casaRosaInterior.ts` (see `docs/casa-rosa.md`) |
| Inside the Lucky Bastard Saloon: the club, its light show and its song | `shared/luckyClubPlan.ts`, `src/world/luckyClubInterior.ts`, `src/systems/luckyShow.ts` (see `docs/lucky-club.md`) |
| Inside Honky Tonk Central, three floors and four balconies | `shared/honkyTonkPlan.ts`, `src/world/honkyTonkInterior.ts` (see `docs/honky-tonk-central.md`) |
| Inside Assembly Food Hall, two levels and the passage to 5th Avenue | `shared/foodHallPlan.ts`, `src/world/foodHallInterior.ts` (see `docs/food-hall.md`) |
| Inside Tootsies and Robert's | `shared/tootsiesPlan.ts`, `shared/robertsPlan.ts`, `src/world/bars/` (see `docs/honky-tonk-insides.md`) |
| Jason Aldean’s, four levels including a rooftop deck | `src/world/aldeanInterior.ts` |
| Rideable party buses and pedal tavern | `src/props/broadwayTours.ts`, `src/world/broadwayTours.ts`, `src/systems/partyTours.ts` |
| Shuttle | `src/systems/shuttle.ts` |
| Streets, sidewalks, footprints, door levels | `npm run build:broadway`, then `npm run build:specs` |
| Ground | `tools/python/broadway_terrain.py` |

Run `npm run build:broadway` twice after moving a wall: door levels are read off the ground and feed the next run.
The checks are in `tests/unit/broadway.test.ts`: every door opens onto its sidewalk and can be walked up to, nothing covers a door or a
window, blade signs hang clear of heads and the sidewalks are open two abreast.

## Sources

| What | Source |
|---|---|
| Ground height, curbs, slope (about 23 m down from 8th to 1st) | USGS 3DEP 1 m elevation model, TN Davidson County 2022 |
| Building heights | USGS 3DEP lidar point cloud, 2022 |
| Streets, sidewalks, footprints, signals | OpenStreetMap, read 24 December 2026 |
| Fronts, colors, window counts, street furniture | Google Earth and Google Maps photos, looked at only; nothing is copied or shipped |
| Who is there | Google Maps listings, business sites and local news, December 2026 |

Signs are plain lettering drawn by the game. No logos, no likenesses. Small print on carts and closed doors is ours.

## Behind Fifth + Broadway

At the end of the brick lane two walkways carry on: one climbs four meters to Commerce Street, one runs behind the food hall to 5th Avenue.
Code: `shared/broadway/fifthBack.ts` (layout, shops, signs) and `src/world/fifthBackMesh.ts` (paving, planters, lamps, back wall, roof garden).

- From the map: the outlines, the two walkways and the 501 Commerce name. The way through to Commerce Street is narrower and less certain than the rest: the map
  shows a notch in the building there, not a walkway.
- From Google Earth: the long pale base with a framed entry, the garden on its roof, the dark tower, the low hall's folded pale band on Commerce Street.
- From news and the center's own listing: Shake Shack, Sephora, Free People and Ariat are tenants. **Where in the center each one stands is a guess.**
- Ours: every other shop name, the posters, and the shop windows and green walls on the back of the food hall. No street level photo of these walls was found.

## Every front

| Side | Place | Kind | Size | Status |
|---|---|---|---|---|
| North | Hume-Fogg Academic Magnet High School | Landmark | 70 m wide, 17.2 m high | open |
| North | Free Mason's Lodge | Landmark | 49 m wide, 14.6 m high | open |
| North | The Place at Fifth + Broadway | Landmark | 45 m wide, 26.8 m high | open |
| North | Fifth + Broadway | Landmark | 56 m wide, 13.6 m high | open |
| North | Fifth + Broadway, west shops | Shops | 86 m wide, 16.8 m high | open |
| North | 501 Commerce | Shops and offices | 78 m wide, 16.4 m high, tower 91 m | open |
| North | Apple Downtown Nashville | Shop | 24 m wide, 8.6 m high | open |
| North | Legends Corner | Bar and live music | 21 m wide, 4.6 m high | open |
| North | Ryman Auditorium | Bar and live music | 50 m wide, 13.6 m high | open |
| North | Tootsies Orchid Lounge | Bar and live music | 8 m wide, 9.2 m high | open |
| North | The Second Fiddle | Bar and live music | 8 m wide, 9.7 m high | closed 1 January 2026, sign still up |
| North | Layla's Honky Tonk | Bar and live music | 6 m wide, 9.8 m high | open |
| North | Robert's Western World | Bar and live music | 7 m wide, 9.9 m high | open |
| North | 416 Broadway | Bar and live music | 7 m wide, 9.9 m high | Jack's Bar-B-Que until August 2025, now owned by Robert's |
| North | The Stage on Broadway | Bar and live music | 12 m wide, 10.8 m high | open |
| North | Big Time Boots | Shop | 6 m wide, 10.9 m high | open |
| North | Lucky Bastard Saloon | Bar and live music | 9 m wide, 16.8 m high | building sold June 2026, open |
| North | Lucky Bastard Saloon annex | Bar and live music | 11 m wide, 8.8 m high | open |
| North | Dierks Bentley's Whiskey Row | Bar and live music | 15 m wide, 17.0 m high | open |
| North | Margaritaville | Food and drink | 21 m wide, 15.0 m high | open |
| North | Boot Barn | Shop | 7 m wide, 13.3 m high | open |
| North | Boot Barn (318) | Shop | 8 m wide, 10.5 m high | open |
| North | Tin Roof | Bar and live music | 8 m wide, 11.2 m high | open |
| North | Kane Brown's on Broadway | Bar and live music | 13 m wide, 12.4 m high | open since 22 May 2026 |
| North | Savannah's Candy Kitchen | Food and drink | 9 m wide, 9.6 m high | open |
| North | Miranda Lambert's Casa Rosa | Bar and live music | 9 m wide, 16.2 m high | open |
| North | Whiskey Bent Saloon | Bar and live music | 9 m wide, 16.2 m high | open |
| North | Boot Country | Shop | 8 m wide, 16.4 m high | open |
| North | Ole Red | Bar and live music | 18 m wide, 19.6 m high | open |
| North | Raising Cane's | Food and drink | 16 m wide, 17.8 m high | open |
| North | Redneck Riviera (210) | Bar and live music | 8 m wide, 11.0 m high | open |
| North | Redneck Riviera | Bar and live music | 8 m wide, 7.1 m high | open |
| North | Chief's on Broadway | Bar and live music | 26 m wide, 20.3 m high | open |
| North | Silver Dollar building | Bar and live music | 13 m wide, 12.8 m high | open |
| North | Hard Rock Cafe | Food and drink | 35 m wide, 6.2 m high | open |
| South | US Customs House | Landmark | 93 m wide, 13.4 m high | open |
| South | Nashville First Baptist Church | Landmark | 45 m wide, 11.5 m high | open |
| South | Bridgestone Arena | Landmark | 86 m wide, 9.3 m high | open |
| South | Rippy's Honky Tonk | Bar and live music | 13 m wide, 9.4 m high | open |
| South | Rippy's Smokin' Bar | Bar and live music | 6 m wide, 9.6 m high | 427 Broadway, used with Rippy's |
| South | Mellow Mushroom | Food and drink | 9 m wide, 9.5 m high | open |
| South | AJ's Good Time Bar | Bar and live music | 14 m wide, 13.3 m high | open |
| South | Nashville Crossroads | Bar and live music | 7 m wide, 12.7 m high | still listed, could not be confirmed for December 2026 |
| South | Adcock's Honky Tonk | Bar and live music | 6 m wide, 12.8 m high | 417 Broadway, the old record shop; opens 30 December 2026 |
| South | Broadway police post | Landmark | 3 m wide, 10.2 m high | open |
| South | Friends in Low Places | Bar and live music | 19 m wide, 11.8 m high | open |
| South | Nudie's Honky Tonk | Bar and live music | 8 m wide, 11.3 m high | open |
| South | JBJ's Nashville | Bar and live music | 10 m wide, 21.5 m high | open |
| South | Merchants | Food and drink | 15 m wide, 13.4 m high | closed for now |
| South | Honky Tonk Central | Bar and live music | 14 m wide, 13.4 m high | open |
| South | Schermerhorn Symphony Center | Landmark | 84 m wide, 14.5 m high | open |
| South | Honky Tonk Central (east) | Bar and live music | 7 m wide, 13.2 m high | open |
| South | Nashville Gifts | Shop | 6 m wide, 8.6 m high | open |
| South | Betty Boots | Shop | 6 m wide, 11.4 m high | open |
| South | Broadway Brewhouse & Mojo Grill | Bar and live music | 8 m wide, 11.4 m high | open |
| South | Broadway Brewhouse | Bar and live music | 8 m wide, 11.4 m high | open |
| South | Jason Aldean's Kitchen + Rooftop Bar | Bar and live music | 16 m wide, 13.8 m high | open |
| South | Posty's | Bar and live music | 13 m wide, 15.8 m high | open since July 2025 |
| South | Luke's 32 Bridge | Bar and live music | 12 m wide, 8.6 m high | open |
| South | Kid Rock's Big Honky Tonk & Steakhouse | Bar and live music | 17 m wide, 16.6 m high | open |
| South | 219 Broadway | Bar and live music | 8 m wide, 14.9 m high | no tenant found; the sign is ours |
| South | Jelly Roll's Goodnight Nashville | Bar and live music | 14 m wide, 20.6 m high | open |
| South | Bootleggers Inn | Shop | 7 m wide, 8.4 m high | open, building for sale since March 2026 |
| South | Whiskey River Saloon | Bar and live music | 30 m wide, 12.1 m high | open |
| South | 105 Broadway | Bar and live music | 16 m wide, 15.6 m high | Nashville Underground until 31 May 2026, for sale |
| South | Acme Feed & Seed | Food and drink | 15 m wide, 14.9 m high | open |

Also there: two food trucks in the gap at 315, a food yard with a barrel canopy at 2nd, a pedal tavern, hot dog carts, buskers' pitches,
the river wall and the east bank with the stadium as scenery. South of the strip you can walk out over the river on the John Seigenthaler
Pedestrian Bridge as far as the barrier. The sidewalks are busiest from sundown until the bars close.

## Simplified on purpose

- Streets behind Broadway use mapped outlines and lidar heights with the game's stock walls.
- The buildings from 6th to 8th, the Schermerhorn and the AT&T tower are plain. The bars are 1st to 5th.
- Only some places can be entered: Casa Rosa, Honky Tonk Central, Lucky Bastard Saloon, Tootsies, Robert's Western World, Jason Aldean's,
  Assembly Food Hall
  and the garage under Fifth + Broadway. The drive into the garage on Broadway is an opening: walk in, no key.
- An earlier, unfinished club for Jason Aldean's (`docs/aldeans-club.md`) is still in the code but has no door.
- Ole Red is a bar in the old Broadway National Bank. The bank's name is still cut in the stone, as on the real building.
- The retractable bollards by Rep. John Lewis Way are lowered: the street never closes to cars.

### Jason Aldean’s Kitchen + Rooftop Bar

The [opening announcement](https://jasonaldeansbar.com/nashville/nashville-opening-announcement/) describes four stories, the tractor and the outdoor patio. [The Infatuation](https://www.theinfatuation.com/nashville/reviews/jason-aldean-s-kitchen-rooftop-bar) describes the red booths, bottle display, Food Basket and bigger rooftop stage. The front door, street width and deck elevation follow the exterior lot. The stairs, floor assignments, playable depth, fittings and painted view are approximations. The rear service areas are omitted.
