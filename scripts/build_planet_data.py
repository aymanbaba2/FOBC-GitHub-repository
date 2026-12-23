"""Build the pixel grids for Home's scroll story.

Inputs (download once, keep outside the repo):
  ne_50m_land.geojson, ne_10m_land.geojson   Natural Earth (public domain)
  osm_campus.json   Overpass: way["building"] + campus outlines in 42.329,-71.18,42.343,-71.16
  osm_water.json    Overpass: natural=water / riverbank in 42.28,-71.26,42.42,-71.00
OSM data © OpenStreetMap contributors, ODbL.

Usage:
  python3 scripts/build_planet_data.py <ne50> <ne10> <osm_campus> <osm_water> public/assets/data
Writes earth.js, boston.json, campus.json. The globe is on screen first, so its data loads as a
script beside story.js; Safari downloads a preloaded JSON file twice.
"""
import base64
import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ne50, ne10, osm_campus, osm_water, out_dir = sys.argv[1:6]
out = Path(out_dir)
out.mkdir(parents=True, exist_ok=True)

BC = (-71.1685, 42.3355)  # lon, lat of Gasson Hall area


def bits(flags):
    data = bytearray((len(flags) + 7) // 8)
    for i, on in enumerate(flags):
        if on:
            data[i >> 3] |= 1 << (i & 7)
    return base64.b64encode(bytes(data)).decode()


def rings(geojson_path):
    geo = json.load(open(geojson_path))
    for feature in geo["features"]:
        g = feature["geometry"]
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        for poly in polys:
            for i, ring in enumerate(poly):
                yield i == 0, ring


def raster(ring_iter, bbox, w, h):
    """Even-odd raster of rings into a w×h mask over bbox (lon0, lat0, lon1, lat1)."""
    lon0, lat0, lon1, lat1 = bbox
    img = Image.new("1", (w, h), 0)
    draw = ImageDraw.Draw(img)
    for outer, ring in ring_iter:
        pts = [((x - lon0) / (lon1 - lon0) * w, (lat1 - y) / (lat1 - lat0) * h) for x, y in ring]
        if len(pts) >= 3:
            draw.polygon(pts, fill=1 if outer else 0)
    return img


# ---- Earth: Fibonacci sphere points, land flags (two densities). ----
world = raster(rings(ne50), (-180, -90, 180, 90), 3600, 1800)
earth = {}
for key, n in (("desktop", 42000), ("mobile", 18000)):
    flags = []
    golden = math.pi * (3 - math.sqrt(5))
    for i in range(n):
        y = 1 - (i + 0.5) / n * 2
        theta = golden * i
        lat = math.degrees(math.asin(y))
        lon = math.degrees(math.atan2(math.sin(theta), math.cos(theta)))
        px = min(3599, int((lon + 180) / 360 * 3600))
        py = min(1799, int((90 - lat) / 180 * 1800))
        flags.append(world.getpixel((px, py)) == 1)
    earth[key] = {"n": n, "land": bits(flags), "count": sum(flags)}
(out / "earth.js").write_text("window.FOBCEarth=" + json.dumps(earth, separators=(",", ":")) + ";\n")


# ---- Boston: land grid with OSM water carved out. ----
def stitch(segments):
    """Join open member ways end-to-end into closed rings."""
    segs = [list(seg) for seg in segments if len(seg) >= 2]
    rings_out = []
    while segs:
        ring = segs.pop()
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for k, seg in enumerate(segs):
                if seg[0] == ring[-1]:
                    ring += seg[1:]
                elif seg[-1] == ring[-1]:
                    ring += seg[-2::-1]
                elif seg[-1] == ring[0]:
                    ring = seg[:-1] + ring
                elif seg[0] == ring[0]:
                    ring = seg[:0:-1] + ring
                else:
                    continue
                segs.pop(k)
                changed = True
                break
        rings_out.append(ring)
    return rings_out


def osm_rings(path, keep=lambda tags: True):
    for el in json.load(open(path))["elements"]:
        if not keep(el.get("tags", {})):
            continue
        if el["type"] == "way" and el.get("geometry"):
            yield True, [(p["lon"], p["lat"]) for p in el["geometry"]]
        elif el["type"] == "relation":
            for role in ("outer", "inner"):
                members = [[(p["lon"], p["lat"]) for p in m["geometry"]] for m in el.get("members", [])
                           if m.get("geometry") and (m.get("role") or "outer") == role]
                for ring in stitch(members):
                    yield role == "outer", ring


BOSTON = (-71.30, 42.24, -70.90, 42.44)
bw, bh = 200, 136  # ~0.002° cells; aspect corrected for latitude
land = raster(rings(ne10), BOSTON, bw * 4, bh * 4)
water = Image.new("1", land.size, 0)
wd = ImageDraw.Draw(water)
lon0, lat0, lon1, lat1 = BOSTON
for outer, ring in osm_rings(osm_water):
    pts = [((x - lon0) / (lon1 - lon0) * land.size[0], (lat1 - y) / (lat1 - lat0) * land.size[1]) for x, y in ring]
    if len(pts) >= 3:
        wd.polygon(pts, fill=1 if outer else 0)
flags = []
for j in range(bh):
    for i in range(bw):
        box = (i * 4, j * 4, i * 4 + 4, j * 4 + 4)
        l = sum(land.crop(box).get_flattened_data()) / 16
        wv = sum(water.crop(box).get_flattened_data()) / 16
        flags.append(l > 0.5 and wv < 0.35)
bc_cell = [round((BC[0] - lon0) / (lon1 - lon0) * bw), round((lat1 - BC[1]) / (lat1 - lat0) * bh)]
json.dump({"w": bw, "h": bh, "bbox": BOSTON, "land": bits(flags), "bc": bc_cell},
          open(out / "boston.json", "w"), separators=(",", ":"))


# ---- Campus: voxel cells from building footprints. ----
CAMPUS = (-71.1800, 42.3290, -71.1600, 42.3430)
cell_m = 9.0
m_lon = 111320 * math.cos(math.radians(42.336))
cw = int((CAMPUS[2] - CAMPUS[0]) * m_lon / cell_m)
ch = int((CAMPUS[3] - CAMPUS[1]) * 110540 / cell_m)
elements = json.load(open(osm_campus))["elements"]
campus_outline = next(e for e in elements if e.get("tags", {}).get("name") == "Boston College Chestnut Hill Campus")
campus_mask = raster([(True, [(p["lon"], p["lat"]) for p in campus_outline["geometry"]])], CAMPUS, cw, ch)

DEFAULT_LEVELS = {"dormitory": 5, "university": 4, "school": 3, "dining_hall": 3, "house": 2, "detached": 2, "garage": 2, "shed": 1}
cells = {}
for el in elements:
    tags = el.get("tags", {})
    if "building" not in tags or not el.get("geometry"):
        continue
    levels = tags.get("building:levels")
    try:
        height = float(tags.get("height", "").split()[0]) if tags.get("height") else (float(levels) * 3.4 if levels else DEFAULT_LEVELS.get(tags["building"], 3) * 3.4)
    except ValueError:
        height = 10.0
    name = tags.get("name", "")
    img = raster([(True, [(p["lon"], p["lat"]) for p in el["geometry"]])], CAMPUS, cw, ch)
    bbox = img.getbbox()
    if not bbox:
        continue
    for y in range(bbox[1], bbox[3]):
        for x in range(bbox[0], bbox[2]):
            if not img.getpixel((x, y)):
                continue
            on_campus = campus_mask.getpixel((x, y)) == 1
            kind = 2 if name == "Gasson Hall" else (1 if on_campus else 0)
            h = height * (1.9 if kind == 2 else 1)
            prev = cells.get((x, y))
            if not prev or prev[1] < h:
                cells[(x, y)] = (kind, h)

water_img = raster(osm_rings(osm_water), CAMPUS, cw, ch)
water_cells = [[x, y] for y in range(ch) for x in range(cw) if water_img.getpixel((x, y)) and (x, y) not in cells]
voxels = [[x, y, max(1, round(h / cell_m)), k] for (x, y), (k, h) in sorted(cells.items(), key=lambda kv: (kv[0][1], kv[0][0]))]
json.dump({"w": cw, "h": ch, "cell": cell_m, "bbox": CAMPUS, "voxels": voxels, "water": water_cells},
          open(out / "campus.json", "w"), separators=(",", ":"))

print("earth", {k: v["count"] for k, v in earth.items()}, "boston", sum(flags), "of", len(flags),
      "campus", len(voxels), "cells,", sum(1 for v in voxels if v[3] == 1), "on campus,", len(water_cells), "water", cw, "x", ch)
