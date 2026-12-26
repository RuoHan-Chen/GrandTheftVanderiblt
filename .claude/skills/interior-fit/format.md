# Plan format

A complete working example with every feature is `tests/fixtures/testInterior.ts`. Types are in `shared/interiorPlan.ts`.

## A new building
1. Create `shared/interiors/<slug>.ts`:

```ts
import type { InteriorPlan } from "../interiorPlan";

export const EXAMPLE_HALL: InteriorPlan = {
  slug: "exampleHall",              // letters and digits: mesh names, previews, data/reference/<slug>/
  buildingId: "way/000000000",      // OSM id
  landmark: "Example Hall",         // LANDMARKS name, so exits are checked against its outside doors
  grid: 59,                         // the same grid as the massing
  elevation: 1600,                  // world height of the ground floor, see below
  storey: 4.2,                      // height of the top floor
  frame: { px: [120, 640], uw: [-12.5, -30], pxPerM: 13.3, top: "+u" },
  floors: [{ id: "1", y: 0, slabs: [], walls: [], rooms: [] }],
};
```

2. Add it to `INTERIOR_PLANS` in `shared/interiors/index.ts`. That puts it in the game and under the shared tests.

`elevation`: interiors sit high above the city, 100 m apart. Taken: see the `elevation:` values in `src/core/config.ts` and in `shared/interiors/`.

## Frame
It ties screenshot pixels to the building grid so doors line up with the outside.
- `px` and `uw`: one pixel and the grid point it is. Use an outside corner you can find in both, taking u and w from a volume in the building's `Massing`.
- `pxPerM`: from the scale bar, or the pixel width of a volume divided by its width in meters.
- `top`: which way the top of the screenshot faces on the grid. `+u` is grid north, `+w` grid east.
- A floor cropped or zoomed differently gets its own `frame`.

Everywhere else, sides are words about the screenshot: `"top"`, `"right"`, `"bottom"`, `"left"`.

## Floors
- `id`: `"1"` to `"9"` or `"B"`. `y`: meters above the ground floor (basement negative). Exactly one floor has `y: 0`.
- `slabs`: rectangles `[x0, x1, y0, y1]` covering the floor outline. Stair holes and ceilings are cut automatically.
- `rooms`: `{ name, at: [x, y] }`, a point clear of walls inside each room.
- `lights`: `[x, y]` points. Default is one per room; add more in long corridors. `[x, y, h]` hangs one lower than the ceiling, h meters above the floor, for a suspended ceiling or to light the underside of a stair. Keep to 8 per floor: one surface takes ten lights and the sky uses two.
- `hideLamps: true` when the fixtures already draw the lamps.

## Walls
`{ dir: "x", at: 90, from: 0, to: 200, t: 3, openings: [...] }`
- `dir: "x"` runs left to right at pixel row `at`; `"y"` runs top to bottom at column `at`. `t` is thickness in pixels.
- Ends within a few pixels of a crossing wall snap onto it.
- `style`: `"half"`, `"glass"` or `"rail"`. Leave out for a full wall.
- `height`: meters, for a divider that stops short of the ceiling.
- A wall that changes along its length (part full, part half) is two entries on the same line.
- Openings, `a` to `b` in pixels along the wall:
  - `{ kind: "door" }` gap with a lintel. Any width; add `head: 3` for a taller header over a wide entrance
  - `{ kind: "open" }` gap up to the ceiling
  - `{ kind: "shut" }` a closed door to a room nobody enters; give that room no `rooms` entry
  - `{ kind: "window" }` sill, glass, lintel
  - `{ kind: "exit", name: "Front doors" }` a door that leaves the building. Add `out: "left"` (or another side) if there is floor on both sides.
    Add `glazed: true` for a clear leaf with glass above it. Give that wall a `height` where the glass stops at a header.

## Stairs
`{ from: "1", to: "2", rect: [150, 190, 10, 70], up: "top", shape: "switchback", firstLane: "left" }`
- `rect` is the whole stair well in the lower floor's pixels. `up` is the way you face on the first flight.
- `"straight"` is one flight across the whole rect. `"switchback"` goes up one half, turns on a landing and comes back; `firstLane` is the half you start in.
- Leave about 1 m of floor before the bottom step and after the top one.
- Steeper than 40 degrees fails the checks: lengthen the rect.
- Handrails, the rail round the hole, the wall between flights and the block under the lowest flight are automatic.

### Turning stairs
For flights that are skewed or change direction in an open hall. Example: `TURNING_STAIR` in `tests/fixtures/testInterior.ts`, and the Chemistry stair in `shared/interiors/stevenson.ts`.

```ts
{ from: "1", to: "2", rect: [150, 190, 10, 70], shape: "turning",
  openSteel: { cap: oak, post: steel, band: cream },
  runs: [
    { start: [[152, 68], [165, 68]], end: [[152, 30], [165, 30]], steps: 14,
      landing: { outline: [[152, 12], [188, 12], [188, 28], [165, 30], [152, 30]], via: [[158, 20], [176, 20]] } },
    { start: [[188, 28], [170, 30]], end: [[190, 69], [174, 70]], steps: 14 },
  ] }
```
- Each run is one flight, between its first and last tread edge. Give both edges in the same order (the same side first), so the flight does not cross itself.
- `steps` counts risers. The floor height is shared out by steps, so the landings land where the drawing puts them.
- Every run but the last needs a `landing`: a convex `outline`, and `via`, the points a walker crosses it by.
- `rect` only marks the plan area to keep clear. The upper floor's `slabs` must already leave the opening, with `openAbove` below it and `canopy` over it.
- Rails follow the flights. Add level ones round the landings and the opening with `guards` (`points`, and `y` above that floor).
- Optional: `runner` (`color`, `riser`, `inset`, `thickness`) is a covering that leaves the ends of the steps showing, and `cheek` is how far the steps show above the stringer, in meters. Use the same number as `drop` on the landing guards.
- Nothing closes the space under the first flight. Fill it with a solid fixture where people would walk into the stair.

## Elevators
`{ car: "K1", at: [120, 40], faces: "left", floors: ["1", "2"] }`
- `at` is the middle of the doors, on a traced wall, in the first listed floor's pixels. `faces` is the side you call it from.
- The doorway is cut for you. The car reaches 1.7 m behind the wall, so trace the shaft walls around it.
- One entry per car; a car lists every floor it serves. `width` is optional, in meters.

## Glass, braces and the view out
- A fixture with `surface: "glass"`, or a prism with `glass: true`, is a clear pane that collides. Use it where the framing is drawn by hand.
- `beams` on a floor: `{ from: [x, y, h], to: [x, y, h], size: [width, depth], color }`, for braces and carved lines. They do not collide.
- `tubes` on a floor: `{ from, to, radius, endRadius, color }`, for round ducts, cups and lamp shades. `glow: true` on a tube or a beam makes it shine, for neon. Example: `shared/interiors/cookOut.ts`.
- `backdrop` on the plan is painted scenery outside clear glass: `boxes`, `prisms` and `beams` on the plan's frame, with heights from the ground floor. It is one unlit mesh that goes dark at night. `sun` and `shade` set its painted light. The campus is not loaded indoors, so keep this to flat fronts, ground and a few trees, and put a `sky` box behind them.

## Matching photos
`data/reference/<slug>/interior/photos.json` (gitignored), one entry per photo worth comparing:

```json
[{ "file": "photos/entrance.jpg", "floor": "1", "at": [101, 140], "look": [100, 40], "tilt": 0 }]
```
`at` is where the photographer stood and `look` a point they faced, both in that floor's plan pixels. `tilt` raises the aim in meters. `fov` is the lens in vertical degrees, about 57 for a 0.5x phone video. jpg or png.

## Finishes
Optional `finish: { floor, ceiling, wall, door, stair, rail }` colors as `[r, g, b, 1]`, and `lightColor: [r, g, b]`. `glass: { tint: [r, g, b], alpha }` replaces the default blue pane, for clear modern storefronts. `lightRange` (meters) sets how far the lamps reach, for a building that needs more than the shared value. Sizes shared by all plan interiors are in `CONFIG.planInterior`.

## Raked stands (`arena`)
For a gym, theater or stadium bowl. `arena` on the plan is an `ArenaSpec` (`shared/arena.ts`); `shared/interiors/memorialArena.ts` is the full example and the test house has a small one.
- Court meters: X along the grid's u, Y along its w, Z up from the court floor. `centre` is the middle of the court on the grid, `floor` the court's height above the plan's ground floor.
- `tiers`: blocks of rows with `rows`, `front`, `tread`, `z0`, `rise`, `half` width, `bow` (how far the ends curve in), `aisles`, and a level floor out to `back`. `hang` makes one a balcony. `cut` leaves out rows for a tunnel. `backWall` has the doorways: line the plan's slab up with `back` and give its wall there an `"open"` gap.
- `hall` (optional): court, goals, towers, scoreboard, roof steel, spotlights, banners and press gallery.
- Ribbons, video boards and clocks move. Their art is in `src/world/arenaLive.ts`, the generic screen in `src/world/liveScreen.ts`, settings in `CONFIG.arena.live`.
- People in arena seats are drawn by `src/systems/standCrowd.ts` (`CONFIG.arena.crowd`), not one by one like other room people.
- Faces that lie one over another need at least `CONFIG.arena.layer` (3 cm) between them, or they flicker from across the hall.
- A flat black box is drawn round the whole plan (`shellMargin`), so a gap shows black and never the sky. Close gaps beside the rows with `past` on the tier.
- To make a hoop playable, add it at the end of `HOOP_SITES` (`shared/basketballHoops.ts`) with `indoor`. That also hangs its net and puts it on the map.
- People walk on smooth slopes under the steps. Seats have no collision. The shared checks only cover the flat floors, so add walking routes for the stands to `tests/unit/interior-plans.test.ts`.

With no drawing to trace, `outlineWalls` (`shared/planOutline.ts`) builds the walls round a set of slab rectangles.
