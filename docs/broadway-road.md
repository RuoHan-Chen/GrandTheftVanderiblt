# The roads from campus to Lower Broadway

Broadway from the West End split to the first block of Lower Broadway, 1.6 km, with the buildings on both sides. West End Avenue, 0.65 km,
from the campus edge at 20th to where it joins Broadway at 16th, with the blocks between the two roads and Hayes Street north of it.

| What | Where |
|---|---|
| The lines of both roads | `shared/broadwayRoad.ts` |
| Map data | `data/osm/road.json`, and `road-under.json` for the interstate, tracks, lots, lights and crosswalks (`tools/fetch/road.ts`) |
| The two bridges: plan, heights, what is open below | `shared/roadBridges.ts` |
| Their decks, columns, railings and paint, the median barrier and the gores | `src/world/roadBridges.ts` |
| Rails and freight cars | `src/world/railYard.ts` |
| Ground, with both bridges filled in as banks that the game digs out on load | `tools/python/road_terrain.py` |
| Roof heights from the lidar | `tools/python/road_heights.py` to `data/lidar/out/road-heights.json` |
| Shapes, walls and signs of the larger buildings | `shared/roadBuildings.ts` |
| Everything into `public/world` | `npm run build:road`, after the other world builds |

All ids that `build:road` adds start with `road/`, so other builds keep them and a rerun replaces them.

## Bridges

Broadway crosses the interstate on a green steel bridge (66 m) and the Gulch on a longer rust colored one (156 m). You can drive over
both, and under both: three lanes each way of interstate with a ramp on either side, 11th Avenue, the greenway and five tracks.

- `onLevel` picks the deck or the ground from the height of whoever asks. Cars, rides, other players and the player's own car use it.
- Traffic on the deck and below ignore each other, and the interstate ignores the lights of the streets above it.
- The crowd knows one height for each spot, so it walks over the bridges. Its walks are cut where they pass under. You can walk there.
- Lanes, turn bays, the striped median, stop lines, railings, planters, columns and chevrons follow Street View (2012 to 2025) and the
  Metro 2026 aerial. Both were only looked at.

Traffic lights, stop lines behind the crosswalks and crossings come from the map. West End Avenue and Broadway each have their own stop
line at 16th (`splitWestEnd`). Where a street gains a lane, `tapers` eases the curb over.

## Heights

All from the 2022 lidar, not the map tags, which run up to 7 m off for the towers. Five small structures in the park beside
the Grand Hyatt are newer than the flight: their heights (3 to 3.8 m) are guesses.

## What is guessed

- Wall materials. Footprints, heights, setbacks and roof shapes are measured. Colors and window patterns are from memory of the
  street, or picked from the building's id when it has no row in `shared/roadBuildings.ts`. None were checked against photos.
- The U.S. Bank branch at 17th is in the map and the 2022 lidar, but the 2026 aerial shows a new building on its lot. It has no
  map outline yet, so the bank is still the one built.
- Signs are plain text, only where the map names the place.

- Two hotels on Hayes Street (20th corner, and 19th to 20th) are newer than the lidar: 5 and 7 floors are guesses. The first is not mapped,
  so its outline was read off the 2026 aerial (`ROAD_OUTLINES`). Three mapped buildings, one on a lot now dug up and a lane are gone on that aerial (`ROAD_GONE`).

## Known limits

- West End Avenue has no street trees or lamps, like the rest of the road: both stop at `shared/playZone.ts`.
- North of Hayes Street three buildings are cut off where the ground ends, and the corner of a fourth (`way/1390777180`, 20 m2) is
  still the far-city block you can walk into.

- North of 8th Avenue two mapped low buildings (`way/168993897`, `way/1115859593`) are left out: the demolition lot has that ground.
- Interstate ramps that are on bridges of their own are left out: the ground has more than one level only under Broadway.
  Where a ramp passes under one of them, `RAMP_CUTS` digs it an open cut.
- The interstate and the tracks end at the edge of the baked ground, about 150 m to each side of Broadway. Cars there drive off the map.
- Freight cars never move, and which places on the track are empty is made up. The exit signs over the interstate are blank.
