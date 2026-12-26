"""Ground under the two roads from campus to Lower Broadway: the same USGS 1 m elevation as broadway_terrain.py, only in the chunks
within MARGIN of them (shared/broadwayRoad.ts) that no other bake covers. Where it meets the campus or downtown ground it takes
their heights, easing back to the scan over BLEND_M. Needs numpy, rasterio, pyproj, scipy.
Run from the repo root, after broadway_terrain.py: python tools/python/road_terrain.py"""
import json, math, os, re
import numpy as np
import rasterio
from pyproj import Transformer
from rasterio.windows import from_bounds
from scipy import ndimage

ORIGIN = (36.1482, -86.8028)  # shared/world.ts
CHUNK, SPACING, N = 128, 2, 64
OUT = "public/world"
URL = "/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/TN_DavidsonCounty_D22/TIFF/USGS_1M_16_{}_TN_DavidsonCounty_D22.tif"
BLEND_M = 60.0
# The scan leaves out bridges, so Broadway would drop 7 m into the interstate cut and 8 m into the railroad gulch. The decks in
# shared/roadBridges.ts are filled in as banks this wide each side of the line, and the game digs out what is open under them.
DECK_HALF = 16.0

DECKS = json.loads(re.sub(r",\s*\]", "]", re.search(r"DECK_POINTS.*?= (\[.*?\n\]);", open("shared/roadBridges.ts").read(), re.S).group(1)))

src = open("shared/broadwayRoad.ts").read()
lines = [[(float(a), float(b)) for a, b in re.findall(r"\[(-?\d+), (-?\d+)\]", src.split(name)[1].split(";")[0])] for name in ("ROAD_LINE", "WEST_END_LINE")]
MARGIN = float(re.search(r"ROAD_MARGIN = (\d+)", src).group(1))

manifest = json.load(open(f"{OUT}/terrain.json"))
mine = {(c["cx"], c["cz"]) for c in manifest["chunks"] if c.get("road")}  # a rerun replaces its own
have = {(c["cx"], c["cz"]): c["terrain"] for c in manifest["chunks"] if (c["cx"], c["cz"]) not in mine}
new = {(int(a), int(b)) for a, b in re.findall(r"\[(\d+), (\d+)\]", src.split("ROAD_CHUNKS")[1].split(";")[0])} - have.keys()
for (ax, az), (bx, bz) in (leg for line in lines for leg in zip(line, line[1:])):
    for t in np.linspace(0, 1, int(math.hypot(bx - ax, bz - az) // 4) + 2):
        x, z = ax + (bx - ax) * t, az + (bz - az) * t
        for cx in range(math.floor((x - MARGIN) / CHUNK), math.floor((x + MARGIN) / CHUNK) + 1):
            for cz in range(math.floor((z - MARGIN) / CHUNK), math.floor((z + MARGIN) / CHUNK) + 1):
                if (cx, cz) not in have: new.add((cx, cz))

cx0, cx1 = min(c for c, _ in new) - 1, max(c for c, _ in new) + 1
cz0, cz1 = min(c for _, c in new) - 1, max(c for _, c in new) + 1
gx = cx0 * CHUNK + np.arange((cx1 - cx0 + 1) * N + 1) * SPACING
gz = cz0 * CHUNK + np.arange((cz1 - cz0 + 1) * N + 1) * SPACING
GX, GZ = np.meshgrid(gx, gz)

tf = Transformer.from_crs(4326, 26916, always_xy=True)
e0, n0 = tf.transform(ORIGIN[1], ORIGIN[0])
pad = 8
x0, x1, z0, z1 = int(gx[0]) - pad, int(gx[-1]) + pad, int(gz[0]) - pad, int(gz[-1]) + pad
dem = np.full((z1 - z0, x1 - x0), np.nan)
X, Z = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(z0, z1) + 0.5)
for tile in ("x51y400", "x52y400", "x51y401", "x52y401"):
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif"), rasterio.open(URL.format(tile)) as s:
        b = s.bounds
        l, btm, r, top = max(b.left, e0 + x0), max(b.bottom, n0 + z0), min(b.right, e0 + x1), min(b.top, n0 + z1)
        if l >= r or btm >= top: continue
        w = from_bounds(l, btm, r, top, s.transform).round_offsets().round_lengths()
        a, t = s.read(1, window=w).astype(float), s.window_transform(w)
        col, row = np.floor((X + e0 - t.c) / t.a).astype(int), np.floor((Z + n0 - t.f) / t.e).astype(int)
        ok = (col >= 0) & (row >= 0) & (col < a.shape[1]) & (row < a.shape[0]) & np.isnan(dem)
        dem[ok] = np.where(a[row[ok], col[ok]] < -1000, np.nan, a[row[ok], col[ok]])
hole = np.isnan(dem)
dem[hole] = dem[tuple(i[hole] for i in ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True))]
dem -= manifest["originElevation"]
H = ndimage.map_coordinates(ndimage.gaussian_filter(dem, 1.2), [GZ - z0 - 0.5, GX - x0 - 0.5], order=1, mode="nearest")

# Take the neighbors' heights on their vertices and ease the difference out from there.
known = np.zeros(H.shape, bool)
diff = np.zeros(H.shape)
for (cx, cz), name in have.items():
    if not (cx0 <= cx <= cx1 and cz0 <= cz <= cz1): continue
    raw = open(f"{OUT}/{name}", "rb").read()
    g = np.frombuffer(raw[:4], "<f4")[0] + np.frombuffer(raw[4:], "<u2").reshape(N + 1, N + 1) / 100
    i, j = (cx - cx0) * N, (cz - cz0) * N
    diff[j:j + N + 1, i:i + N + 1] = g - H[j:j + N + 1, i:i + N + 1]
    known[j:j + N + 1, i:i + N + 1] = True
dist, idx = ndimage.distance_transform_edt(~known, sampling=SPACING, return_indices=True)
H = H + diff[tuple(idx)] * np.clip(1 - dist / BLEND_M, 0, 1)

for deck in DECKS:
    near, height = np.full(H.shape, np.inf), np.zeros(H.shape)
    for (ax, az, ay), (bx, bz, by) in zip(deck, deck[1:]):
        t = np.clip(((GX - ax) * (bx - ax) + (GZ - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1)
        d = np.hypot(GX - ax - (bx - ax) * t, GZ - az - (bz - az) * t)
        height = np.where(d < near, ay + (by - ay) * t, height)
        near = np.minimum(near, d)
    H = np.where((near <= DECK_HALF) & ~known, np.maximum(H, height), H)

for c in mine - new: os.remove(f"{OUT}/chunk_{c[0]}_{c[1]}.terrain.bin")
chunks = [c for c in manifest["chunks"] if (c["cx"], c["cz"]) in have]
for cx, cz in sorted(new, key=lambda q: (q[1], q[0])):
    i, j = (cx - cx0) * N, (cz - cz0) * N
    q = np.round(H[j:j + N + 1, i:i + N + 1] * 100).astype(np.int64)
    lo = int(q.min())
    name = f"chunk_{cx}_{cz}.terrain.bin"
    with open(f"{OUT}/{name}", "wb") as f:
        f.write(np.float32(lo / 100).astype("<f4").tobytes()); f.write((q - lo).astype("<u2").tobytes())
    chunks.append({"cx": cx, "cz": cz, "terrain": name, "road": True})
manifest["chunks"] = chunks
json.dump(manifest, open(f"{OUT}/terrain.json", "w"))
print(f"{len(new)} road chunks, seam difference up to {np.abs(diff).max():.2f} m, {len(chunks)} chunks in all: {sorted(new)}")
