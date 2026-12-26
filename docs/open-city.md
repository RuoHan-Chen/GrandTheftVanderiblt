# The open city

Everything past the detailed ground, out to a ring of hills 3.6 km from Kirkland Hall. You can walk, ride and drive anywhere in it. It is
plain on purpose: boxes with painted windows, lumpy trees, streets with sidewalks. Campus, the two roads to Broadway and Lower Broadway keep
their own detail and always win where the two meet.

| Part | Where |
| --- | --- |
| Ground, one height every 16 m, 330 KB zipped | `tools/python/city_terrain.py` to `public/world/city.terrain.bin`, read by `src/world/cityGround.ts` |
| Buildings, streets, water | `public/world/map-context.json` (the map's own file) and `skyline.json` (tall buildings) |
| Shapes, near and far | `src/world/cityTiles.ts` |
| What is drawn when, solid walls | `src/world/skyline.ts` |
| Numbers to tune | `CONFIG.skyline` |

## What gets drawn
- **Loaded chunks** (the render distance setting) show the near form: solid buildings, sidewalks, trees with trunks.
- **All others** show a stand-in from one mesh per 7 by 7 chunks, so what is behind the camera is skipped. Each chunk shows less with
  distance: everything to 900 m, then no houses or side streets to 1.8 km, then only big buildings, main roads and one tree in ten.
- `tests/unit/city.test.ts` fails if the far city passes 200,000 triangles in any of its views. It took 680,000 before, in every direction.
- Phones do not load it. For them the world still ends with the detailed ground.

## Limits
- No traffic, people, street lamps or lit windows.
- Roads cross the interstate and the river on the ground: there are no bridges out here. You can walk on the river.
- Heights of most buildings are a guess from their size; only the towers are mapped.
- The GPS line knows the detailed streets only, and is straight past them.

Pictures and counts from fixed views: `npx tsx tests/e2e/cityShots.ts`.
