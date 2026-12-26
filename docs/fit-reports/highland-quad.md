# Highland Quad exterior fit

## Evidence

The supplied Morgan and Lewis typical floors establish their slab proportions, end projections, and 27 repeated bays. The Chaffin sheets distinguish the six-unit townhouses from the three-story flats. The Mayfield sheets establish the stepped lodge outlines and lower roof projections. The fit registers these exterior outlines to 13 OpenStreetMap records and uses the baked terrain and USGS roof returns to establish exterior elevations. The local archive keeps the plan sheets and public images outside the game's assets.

March 2026 Street View established Lewis's quad façade, Chaffin's recessed bays and exposed stairs, and Mayfield's charcoal shed roofs, concrete lintels and brick walks. February 2025 imagery shows Morgan's raised entrance terrace and retaining edge. Google Earth shows both tower roofs and the connected courts. The overhead imagery is dated October 12, 2025. Google Earth did not show an imagery date for its tilted 3D views. A 2021 student tour corroborates the glass entry and red brick piers at Lewis. [March 2026 quad Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=4ICvU4YQd9_nODRBkjnOnw&heading=151&pitch=0&fov=80) · [March 2026 Mayfield Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=ujDvXm3mZA1_JvkH89LWRA&heading=230&pitch=0&fov=85) · [February 2025 Morgan Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=HEB9E1GVju44AnX2thg6RA&heading=94&pitch=11&fov=85) · [Google Earth southwest oblique](https://earth.google.com/web/@36.14023,-86.80599,174a,390d,35y,25h,59t,0r/) · [Student tour](https://www.youtube.com/watch?v=5UTX_CYP38E&t=40s)

## Model

| Group | Fitted exterior |
| --- | --- |
| Morgan and Lewis | Eleven-story slabs, pale concrete fins and beams, red panels, recessed glazing, projecting end cores, and two housings per roof. Separate podiums and approaches follow each tower's grade. |
| Chaffin A-F | Six staggered blocks with brown brick returns, gravel roofs, recessed ground-floor bays, concrete fascia, divided windows, patios, and exposed landing details at F. |
| Mayfield A-E | Five connected groups with twenty lodge modules, stepped brick outlines, flat upper roofs and charcoal shed roofs over projecting bays. The main court retains its connected pedestrian loop and uses brick-colored paving. |

The window trim, railing profiles and small façade details are estimated from the visible reference angles. Game doors open the existing generic lobby. The plans informed only the exterior fit.

## Independent visual review

The comparison uses the same rubric and ten equally weighted site checks each round. The site checks cover doors, the principal sidewalk, threshold joins, stairs and landings, ramps and slopes, patios and courts, retaining edges, rails, covered routes, and secondary connections. Scores are normalized against visible evidence. The project has no automated silhouette or edge scoring script.

| Group | Round 1 | Round 2 | Round 3 | Final raw score |
| --- | ---: | ---: | ---: | ---: |
| Morgan | 82.3 | 87.8 | 90.0 | 90/100 |
| Lewis | 84.2 | 89.5 | 89.5 | 85/95 |
| Chaffin | 83.8 | 87.4 | 90.3 | 88/97.5 |
| Mayfield | 83.8 | 91.1 | 91.1 | 84.25/92.5 |

The first review led to clearer tower lobby glazing, Morgan's east terrace and stairs, a clear Lewis landing, visible Chaffin C and F landing edges and the D court pipe rail, and textured Mayfield walls, roofs and herringbone paving. The second review confirmed Mayfield above the 90-point threshold and identified Morgan's east ground-floor articulation and Chaffin's court recesses as the highest-priority remaining corrections.

The third review confirmed the new Morgan glazing and service bays, the narrower Chaffin doors with separate sidelights, and the continuous 3 m apron at Chaffin D. Morgan, Chaffin and Mayfield cleared the visual threshold. Lewis remains flagged for further photo fitting. Its covered slot and north stair are walkable, but the straight view through the west opening and the width of the bordering apron differ from March 2026 Street View. Morgan's remaining estimates are its west approach separation and rail finish. Chaffin's court paving curves and Mayfield's rounded southeast junction remain approximate.

The denominator excludes the obscured Lewis far-side landing and east retaining condition, Chaffin ramps without a conclusive matched view, and Mayfield stairs, retaining edges and rails obscured by trees or temporary work. The October 2025 overhead establishes the connected courts but leaves several low details hidden.

## In-game validation

- Regenerated all 1,117 specifications. A parsed comparison against the base revision finds geometry changes on exactly the 13 Highland Quad records.
- The same mesh generator used in the game accepted all 1,117 buildings across baked terrain, with 1,133 entrances campus-wide.
- All 332 unit tests and the production build passed. The build still reports the existing Vite chunk-size warning.
- A Chromium walking probe used the normal terrain, building and prop collision systems. It started from existing sidewalks, reached all 13 fitted doors, verified each building name in the **B** prompt, entered its generated lobby, exited and returned to the original landing. It also walked up and down the Morgan east and Lewis north stairs and returned to the sidewalk. The final Mayfield court walk passed after two modeled trunks were shifted into the planting strips, for 16 collision-enabled checks in total.
- The final `fit-highland` camera set includes clean comparison renders and ordinary gameplay views. Laptop frame rate requires the real-device performance check.

## Chaffin refinement, December 25, 2026

Two things made this round possible: a March 2026 Street View spot inside the Chaffin court (36.1410276, -86.8058447), which the earlier rounds had not matched, and the 2026 leaf-off city aerial. Four cameras (`fit-chaffin-place-photo1` to `photo4`) repeat that spot. Block B's corners in the photo land within 0.4 m of the model, so window, pier and concrete positions were measured from it.

The score is rubric-only and **not independent**: the builder also did the checking. It uses the current 100 point rubric against closer references, so it cannot be compared with the 90.3 above. Both columns below use the same rubric and pictures.

| Item | Points | Before | After |
| --- | ---: | ---: | ---: |
| Plan and silhouette | 20 | 14 | 14 |
| Heights | 15 | 14 | 14 |
| Roof shapes and colors | 10 | 6 | 9 |
| Facade | 15 | 6 | 12 |
| Site parts | 25 | 12 | 18 |
| Colors and materials | 10 | 8 | 9 |
| No visible defects | 5 | 1 | 5 |
| **Total** | **100** | **61** | **81** |

What changed:
- Closed a 0.53 m open slot that ran around every end wall at the height of the concrete band.
- Townhouses A, B, D and E: mirrored pairs of windows, sidelights and doors in place of an even grid, concrete bands 0.8 m deep that stop at the wide piers, lintels up to the roof edge, waist-high brick screens, and low concrete walls in front of the rear patios.
- Flats C and F: stacks of recessed balconies with railings, solid brick beside them, and concrete bands that also cover the next window. F's court stair wall is closed brick.
- Dark metal roof edges on all six, the white coping on F, roof hatches and pipes.
- Concrete tie beams with arched undersides between A and B, B and C, and C and F.
- Site: the short stair with timber posts and pipe rails between D and E, E's brick garden wall, the raised bed between A and B, air conditioners, two notice boards.

Doors, storey heights and block positions did not move. With collision on, a headless player walked up to all six doors and got the right prompt.

## Chaffin outlines and grounds, December 25, 2026

- **Outlines.** All six blocks now stand on the Vanderbilt GIS survey (`tools/build/demolished.ts`), within 0.2 m at every corner; the roofs match the city aerials and 92 percent of the lidar roof points fall inside. OpenStreetMap had them up to 4 m off and each at its own angle. C has its west stair bay, F its two stair bays and its inner step. Roof heights are lidar medians, and doors and interiors moved with the walls.
- **Ground.** Walk grading used to melt every flight into a slope. The surveyed ground now stays inside this block (`terrain.pathGrade.surveyed`), and `CHAFFIN_CUTS` keeps it under every tread.
- **Flights, ramp, walls, rails** (`shared/chaffinSite.ts`): eleven flights, each placed from the 2017 and 2022 aerials with heights from the 2022 lidar, plus the ramp under the B to C beam, retaining walls, raised beds, garden wall, landing, timber posts and pipe rails, picnic table, air conditioners, wall lights, cameras and the scored paving of the court. Morgan's lawn stair moved 10 m south to its real place and Lewis's 4 m west.
- **Walks.** The mapped lines cut through beds and walls. They now follow the real paving over the flights (`tools/build/pathCorrections.ts`), so people do too.
- **Trees** (`tools/build/chaffinTrees.ts`): 26 lidar echoes removed and one sugarberry felled since 2022; every other surveyed trunk is on its surveyed spot.
- **Checks.** `tests/unit/chaffin-fit.test.ts` pins base heights, outlines, doors and every flight. `npx tsx tests/e2e/chaffinWalk.ts` walks the real player up and down all eleven flights and the ramp and to all six doors: 30 of 30.
- Not re-scored: the 81 above describes the model before this round.

## Still open

- **Chaffin site:** the riser counts are read from aerials, good to about one step. The brick or concrete of the walls by Morgan and Lewis, the rails outside the court and the west ends of the two raised beds are estimates: only the court has a photo from the ground.
- **Chaffin ramps:** one built ramp, between B and C. The other step free ways are plain sloped walks, and no switchback shows in any aerial.
- **Chaffin sides hidden by trees or shade in every picture:** the street sides of C and F, the garage sides of A and B, and the south fronts of A, D and E. Their openings follow the pattern of the visible walls.
- **Chaffin small parts:** the stair slots of F and of C's east end follow the two seen in the court. The garage blocks the `u1` camera, and Morgan blocks most of `sw`.
