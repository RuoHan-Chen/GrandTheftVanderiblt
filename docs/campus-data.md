# Campus data for fresh clones

The checked-in snapshot loads the campus and supports building fit checks without downloading map data or installing geospatial tools. See [Credits](../CREDITS.md) for attribution and redistribution terms.

| Files | Purpose |
| --- | --- |
| `data/osm/campus.json` | OpenStreetMap Overpass snapshot from 2026-12-03, used for footprints and building specs |
| `data/lidar/out/building-heights.json` | LiDAR heights used by `build:world` |
| `data/lidar/out/building-chm.json` | LiDAR roof-height grids used by `build:lidar-massing` |
| `public/world/buildings.json`, `building-specs.json`, `paths.json`, `trees.json` | Runtime campus data |
| `public/world/terrain.json` and its 238 `chunk_*.terrain.bin` files | Baked terrain for the game and building validator |
| `public/world/lidar-massing.json` | Generated roof fits used by `build:specs` |

## Streets, sidewalks and parking lots

- A street is cut into pieces on the map and each piece has one width. `src/props/roadTaper.ts` narrows a wide piece toward the narrow one it meets, when the game loads.
- `npm run build:curbside` moves sidewalks that lie half on a road out to its curb, in `paths.json`.
- `npm run build:parking` paves the lots in `tools/build/parkingOutlines.json` (outlines from OpenStreetMap, December 2026, that the older snapshot lacks) and
  writes the stalls and parked cars of every lot nobody has built by hand to `public/world/parking.json`. The rows are worked out from the outline and the drives, not measured.
- After either, run `npx tsx tools/build/settle.ts`: trees that stood on a new lot move beside it, or go when there is no room. Both are needed again after `build:paths`.

## Verify a building fit

Use Node.js 24 and run these commands from the repository root. Rebuild the footprint and roof fit databases when working on the LiDAR pipeline. For changes to a hand-authored fit, start at `npm run build:specs` after installing dependencies.

```sh
npm ci
npm run build:world
npm run build:lidar-massing
npm run build:specs
npm run validate:buildings
npm test
npm run build
npm run dev
```

For a headless render, install the Playwright Chromium runtime once and run the screenshot harness. On headless Linux, use `install --with-deps chromium` if system browser dependencies are missing. The screenshot is written to `tests/e2e/out/`.

```sh
npx playwright-core install chromium
node --import tsx tests/e2e/screenshots.ts fit-carmichael-bird --clean
```

If the `tsx` CLI cannot bind its IPC socket, invoke `tools/build/buildings.ts`, `tools/build/lidarMassing.ts`, and `tools/build/specs.ts` in that order using `node --import tsx`.

## Rebuild the raw LiDAR intermediates

This step is only needed to refresh the source-derived grids or inspect the raw elevation surfaces. USGS hosts the source data for the 2022 `TN_DavidsonCounty_D22` project. Put the eight `USGS_LPC_TN_DavidsonCounty_D22_<tile>.laz` files in `data/lidar/laz/`. The tile IDs are `092150`, `092160`, `104030`, `104040`, `104070`, `104080`, `104110`, and `104120`. [`tools/python/lidar.py`](../tools/python/lidar.py) reads the source DEM windows from USGS 1 m tiles `x51y400` and `x51y401`. [USGS point cloud downloads](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/TN_DavidsonCounty_D22/TN_DavidsonCo_1_2022/LAZ/)

With `pdal` and `gdalwarp` on `PATH`, create `tools/python/.venv` and install `numpy`, `rasterio`, `pyproj`, and `scipy` in it. Run `npm run data:lidar` followed by `npm run data:roofs`. This regenerates the local `dtm.tif`, full-return `dsm.tif`, `veg.tif`, and the class 6 roof raster `bldg05.tif` (about 99 MiB), along with the height and roof-grid JSON. `npm run data:terrain` rebakes the terrain if the DTM or path inputs change. The raw files stay outside Git. The checked-in workflow requires no separate dataset hosting.

Floor plans, photos, and Google Maps or Street View captures used for visual comparison stay in the private `data/reference/` archive. Access to those references is needed for comparing a fit against the original imagery.
