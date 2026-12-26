"""Roof heights of the buildings along the two roads to Lower Broadway, from the USGS 3DEP lidar flight of 2022 (public domain, read off the
Entwine copy on S3, only the squares over the road). Writes data/lidar/out/road-heights.json: for every footprint in data/osm/road.json
the median and 90th percentile height over the ground, meters. Buildings newer than the flight read low.
Needs numpy, pyproj, rasterio, laspy[lazrs]. Run from the repo root: python tools/python/road_heights.py [dsm.npz]"""
import io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import laspy
import numpy as np
from pyproj import Transformer
from rasterio import features
from rasterio.transform import from_origin

EPT = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/TN_DavidsonCo_1_2022/"
ORIGIN = (36.1482, -86.8028)  # shared/world.ts
BOX = (240, 200, 2000, 1420)  # local meters: west, south, east, north
DEPTH = 9  # octree level with one meter spacing

get = lambda path: urllib.request.urlopen(EPT + path, timeout=90).read()
utm, back = Transformer.from_crs(4326, 26916, always_xy=True), Transformer.from_crs(3857, 26916, always_xy=True)
e0, n0 = utm.transform(ORIGIN[1], ORIGIN[0])
merc = Transformer.from_crs(26916, 3857, always_xy=True)
xs, ys = merc.transform([e0 + BOX[0], e0 + BOX[2], e0 + BOX[0], e0 + BOX[2]], [n0 + BOX[1], n0 + BOX[1], n0 + BOX[3], n0 + BOX[3]])
want = (min(xs), min(ys), max(xs), max(ys))
info = json.loads(get("ept.json"))
b = info["bounds"]

def hits(key):
    d, x, y, _ = map(int, key.split("-"))
    s = (b[3] - b[0]) / 2 ** d
    return b[0] + x * s < want[2] and b[0] + (x + 1) * s > want[0] and b[1] + y * s < want[3] and b[1] + (y + 1) * s > want[1]

nodes, todo, seen = {}, ["0-0-0-0"], set()
while todo:
    page = todo.pop()
    seen.add(page)
    for key, n in json.loads(get(f"ept-hierarchy/{page}.json")).items():
        if int(key.split("-")[0]) > DEPTH or not hits(key): continue
        if n == -1:
            if key not in seen: todo.append(key)
        else: nodes[key] = n
print(len(nodes), "tiles", sum(nodes.values()), "points")

W, H = BOX[2] - BOX[0], BOX[3] - BOX[1]
top, low = np.full((H, W), -np.inf), np.full((H, W), np.inf)
def load(key):
    las = laspy.read(io.BytesIO(get(f"ept-data/{key}.laz")))
    c = np.asarray(las.classification)
    x, y = back.transform(np.asarray(las.x), np.asarray(las.y))
    return c, x - e0 - BOX[0], y - n0 - BOX[1], np.asarray(las.z)
with ThreadPoolExecutor(12) as pool:
    for c, x, y, z in pool.map(load, nodes):
        ok = (x >= 0) & (x < W) & (y >= 0) & (y < H) & (c != 7) & (c != 18) & (c != 5) & (z > 100) & (z < 450)
        i, j, z, c = x[ok].astype(int), y[ok].astype(int), z[ok], c[ok]
        np.maximum.at(top, (j, i), z)
        g = c == 2
        np.minimum.at(low, (j[g], i[g]), z[g])
top[~np.isfinite(top)] = np.nan
low[~np.isfinite(low)] = np.nan
if len(sys.argv) > 1: np.savez_compressed(sys.argv[1], top=top, low=low, box=BOX)

out = {}
for e in json.load(open("data/osm/road.json"))["elements"]:
    if "building" not in e.get("tags", {}): continue
    ring = e.get("geometry") or max((m.get("geometry", []) for m in e.get("members", []) if m.get("role") == "outer"), key=len, default=[])
    if len(ring) < 4: continue
    pts = [(a - e0 - BOX[0], c - n0 - BOX[1]) for a, c in (utm.transform(g["lon"], g["lat"]) for g in ring)]
    if not all(0 < x < W and 0 < y < H for x, y in pts): continue
    mask = features.geometry_mask([{"type": "Polygon", "coordinates": [pts]}], (H, W), from_origin(0, 0, 1, -1), invert=True)
    px, py = [int(p[0]) for p in pts], [int(p[1]) for p in pts]
    near = low[max(0, min(py) - 12):max(py) + 12, max(0, min(px) - 12):max(px) + 12]
    d = top[mask]
    d = d[~np.isnan(d)]
    if d.size < 4 or np.isnan(near).all(): continue
    d = d - np.nanpercentile(near, 10)  # over the low side of the ground round it, as the game stands its buildings
    out[f"{e['type']}/{e['id']}"] = {"mid": round(float(np.median(d)), 1), "high": round(float(np.percentile(d, 90)), 1)}
json.dump(out, open("data/lidar/out/road-heights.json", "w"), indent=0, sort_keys=True)
print(len(out), "heights")
