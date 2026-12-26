# Cook Out (1809 West End Ave) fit report

**Exterior: 85 / 100 first look, 92 / 100 final** (second look at commit 924a90c5; pass bar 90). Rubric-only. No lidar heights file or floor plans; heights are judged from the proportions in web photos.

## Second look (after 924a90c5)
| Item | First | Final | Note |
|---|---|---|---|
| Plan and silhouette | 19 | 19 / 20 | Unchanged |
| Heights | 12 | 14 / 15 | Window and awning now match the front photo |
| Roof | 9 | 9 / 10 | Ducting added; it reads a bit like a black ladder |
| Facade | 11 | 13 / 15 | Bright outlined lettering, placards, OPEN LATE |
| Site parts | 23 | 24 / 25 | STOP matches the aerial |
| Colors and materials | 7 | 8 / 10 | Brick good; stone still greyer than the photo; glass is a flat opaque blue grey |
| Visible defects | 4 | 5 / 5 | Curb sawtooth gone |
| **Total** | **85** | **92 / 100** | |

Interior: both white strips and the corridor door slivers are gone. Script neon, drop ceiling, signs, stanchions, table legs, booth backs, lamps and props are in; nothing got clearly worse. Still open (small): front glass outside could be darker with warm light behind (exterior); corridor signs sit above the drop ceiling edge, not hanging below it; a few grout lines poke past the tile end over door frames (room4-b, room3-b); a new black stanchion belt crosses the front of the counter in photo1, where the reference shows none; belts are barely visible.

The fix lists and interior notes below are from the first look.

## Parts seen in the references
- Shell: one storey, stepped footprint, flat white roof, red metal parapet band, rooftop units and ducting.
- Facade zones: street front (window, sign board, awning, stone, corner piers), +u side (ramp side), -u side (steps side), drive-through side, back.
- Site: turf island and curb, back island mulch, steps and rails, ramp with landing and black fence, bin, pole sign with letter board, order board, drive-through window and awning, yellow wedge and bollard, lanes and arrows, STOP lettering, yellow lane line, stalls, wheel stops, accessible bays, bollard row, street and side planting beds, low wall, back service equipment.

## First look scores
| Item | Score | Result |
|---|---|---|
| Plan and silhouette | 19 / 20 | MATCH. Outline, islands and drives follow plan.png |
| Heights | 12 / 15 | CLOSE. Overall height reads right; front window and awning sit high |
| Roof | 9 / 10 | CLOSE. Units placed well; duct cluster thin |
| Facade | 11 / 15 | CLOSE. See zones below |
| Site parts | 23 / 25 | Nearly all present; STOP lettering missing, back equipment sparse |
| Colors and materials | 7 / 10 | CLOSE. Stone dull olive, brick dark, glass flat black |
| Visible defects | 4 / 5 | Curbs are a sawtooth of stepped blocks |

Zones: front CLOSE (dim sign lettering, no placards or window neon). +u side MATCH. -u side MATCH (from the collage, limited). Drive-through side CLOSE (only the aerial shows it). Back could not judge.

## Exterior fixes, ranked by points recovered
1. Stone colour: change the upper stone from olive grey (about 115,105,80) to pale cream (about 200,185,160); lift the brick to a warmer tan (about 160,120,95).
2. Front window at w -121.5, u 724.0 to 730.4: sill FLOOR+0.45 to FLOOR+0.05 (1.0 m), head 3.65 to 3.3 m. Awning low edge 3.85 to 3.45 m. Move the sign board down with it only if it then leaves a gap. (Eyeballed from web-front-2026-04.jpg, about 0.2 m confidence.)
3. Front sign lettering: full-bright red COOK OUT with a white edge, filling about 4.8 x 1.0 m; same bright red on both pole sign faces.
4. Curbs: give each run a sloped, continuous top (or blocks of 0.4 m or less) so no steps show at the front island and street kerb.
5. Window glass: replace near-black with a reflective blue grey, plus a warm interior tint on the front.
6. Front fixtures: two white placards 0.45 x 0.5 m at u 723.7 and u 730.65, y 1.9 m; small red "OPEN LATE" neon inside the window at u 724.8.
7. Paint "STOP" at u 739.3, w -112.4, 2.1 m long (running along u), 0.7 m tall letters.
8. Roof: add dark ducting and pipes over u 727.9 to 730.4, w -102.7 to -96.7, 0.4 m high.

## Interior (not in the score)
Note: the interior renders are stamped 23:36 and `shared/interiors/cookOut.ts` was saved at 23:43, so re-render before judging the items marked "check".

### White strips
- **Left of the side corridor: yes, visible.** In int-cookOut-photo4 a floor-to-tile-top white strip, about 0.1 to 0.2 m, at the end of the neon wall (plan x 897 to 917, y 780). The current source has an end cap there (`tiled({ along: "x", at: 780, out: -1 }, 895, 919)`): check.
- **By the counter's far door: yes, visible, and still in the source.** In photo1, between the dark door and the counter: on the wall at y 62, the door ends at x 985 and tile resumes at x 1000, leaving 0.15 m white from floor to 1.45 m.
- Same fault at the side corridor doors (room4-b): tile stops at x 852, 958, 1052, 1158 while the doors are 860 to 950 and 1060 to 1150, leaving 0.08 m slivers.

### Ranked fixes
1. Extend the far wall tile: `tiled(..., 722, 925)` plus a new 985 to 1000 run on y 62 (or widen the door to 925 to 1000).
2. Corridor tile edges: 852 to 860, 958 to 950, 1052 to 1060, 1158 to 1150.
3. Re-render and confirm the neon wall end cap.
4. Kitchen side hallway (room3-a and b) is bare white wall: add shelves, a door sign, a mop sink or boxes (at least 4 props).
5. Side corridor by the counter: drop ceiling at 2.6 m with the light panel in it (the panel now hangs at 3.6 m in open black), add the red and blue small signs.
6. "Cook Out" neon: cursive mixed case as in the photo, not block capitals; same for "Cookie Dough Milkshakes" and "40+ Fresh Shakes", which is also too dim.
7. Black stanchion posts with belts (1.0 m high) in front of the counter and condiment table, 4 posts.
8. Booth and picnic shapes: curved moulded red backs; picnic table with curved tube legs and angled ends.
9. Banners: add the gold round logo to the purple banner; lamps as translucent woven shades, paler, about 0.45 m across.

## Unusable angles
The Google Earth pairs are mostly blocked by the neighbouring towers or in deep shade (ne, se, sw, u0, u1, w0, w1); only the top view really shows this building, and there is no Street View. Street-level photos of the back, the -u side and the drive-through side would unblock them. A floor plan or a walk-through video would settle interior distances.

## Fixes applied (Dec 25, not re-scored)
Exterior 1 to 8 and interior 1 to 9, except what is listed below. The two white gaps (end of the neon wall, far door by the counter) are closed and confirmed in new renders of int-cookOut-photo1 and photo4. The side windows got the same new sill and head as the front one, so the window lines match each other and the inside.

## Still open
- Stone and brick are as pale as their palette allows (stone base 1, 0.88, 0.76), but the front is in shade at the render hour, so they still read darker than the RGB asked for in fix 1.
- Glass: the warm tint behind the reflection barely shows. The glass reads as an even blue grey.
- Interior fix 6: MILKSHAKES stays in capitals on purpose. The April 2026 photo shows "Cookie Dough" in script over MILKSHAKES in slanted capitals.
- Interior fix 8: the picnic table has bent tube legs, but no angled ends.
- Interior fix 9: lamps are paler and wider, but solid, not see-through. The badge on the banner is a plain gold ring.
- The wording on the two front placards is a guess (too small to read in the photo), as are the props in the kitchen side hallway.
- Back service equipment is still sparse: no photo shows it.
- From 900 m straight up, curbs and awnings are still hidden by the paving layer.
