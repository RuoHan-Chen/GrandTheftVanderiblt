"""Ground of the open city round the baked areas: the same USGS 1 m elevation as road_terrain.py, averaged down to one height every
16 m over the whole square the city covers. Writes public/world/city.terrain.bin: float32 lowest height, then uint16 centimeters over it,
row by row from the south west, west to east. src/world/cityGround.ts reads it and eases it into the real ground.
Needs numpy, rasterio, pyproj, scipy. Run from the repo root: python tools/python/city_terrain.py"""
import json, re
import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from scipy import ndimage

ORIGIN = (36.1482, -86.8028)  # shared/world.ts
URL = "/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/TN_DavidsonCounty_D22/TIFF/USGS_1M_16_{}_TN_DavidsonCounty_D22.tif"
src = open("shared/world.ts").read()
GROUND = json.load(open("public/world/terrain.json"))["originElevation"]
CHUNKS, SPACING = (int(re.search(rf"{name} = (\d+)", src).group(1)) for name in ("CITY_CHUNKS", "CITY_SPACING"))
HALF, FINE = CHUNKS * 128, 4  # meters; the scan is read at FINE and averaged from there

tf = Transformer.from_crs(4326, 26916, always_xy=True)
e0, n0 = tf.transform(ORIGIN[1], ORIGIN[0])
edge = HALF + SPACING
size = 2 * edge // FINE
dem = np.full((size, size), np.nan)
at = np.arange(size) * FINE + FINE / 2 - edge
X, Z = np.meshgrid(at, at)
for tile in ("x51y400", "x52y400", "x51y401", "x52y401"):
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif"), rasterio.open(URL.format(tile)) as s:
        b = s.bounds
        l, btm, r, top = max(b.left, e0 - edge), max(b.bottom, n0 - edge), min(b.right, e0 + edge), min(b.top, n0 + edge)
        if l >= r or btm >= top: continue
        w = from_bounds(l, btm, r, top, s.transform).round_offsets().round_lengths()
        shape = (int(w.height) // FINE, int(w.width) // FINE)
        a, t = s.read(1, window=w, out_shape=shape, resampling=Resampling.average).astype(float), s.window_transform(w)
        a[a < -1000] = np.nan
        dx, dy = w.width / shape[1] * t.a, w.height / shape[0] * t.e
        col, row = np.floor((X + e0 - t.c) / dx).astype(int), np.floor((Z + n0 - t.f) / dy).astype(int)
        ok = (col >= 0) & (row >= 0) & (col < shape[1]) & (row < shape[0]) & np.isnan(dem)
        dem[ok] = a[row[ok], col[ok]]
        print(tile, shape, "read")
hole = np.isnan(dem)
print("holes", hole.mean())
dem = dem[tuple(ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True))]
dem = ndimage.gaussian_filter(dem, SPACING / FINE / 2.5)
grid = np.arange(2 * HALF // SPACING + 1) * SPACING - HALF
rows, cols = np.meshgrid((grid + edge) / FINE - 0.5, (grid + edge) / FINE - 0.5, indexing="ij")
out = ndimage.map_coordinates(dem, [rows, cols], order=1) - GROUND
low = out.min()
with open("public/world/city.terrain.bin", "wb") as f:
    f.write(np.float32(low).tobytes())
    f.write(np.round((out - low) * 100).astype("<u2").tobytes())
print(out.shape, "heights", low, "to", out.max())
