#!/usr/bin/env python3
"""Exports the zero-synth case from zero-synth-case.scad, checks it and writes ../../zero-synth/cad.

  python3 make.py                 export, check, write the STL files and the zip
  python3 make.py --old DIR       also compare with older print_*.stl files, part by part
  python3 make.py --dry           write nothing

Needs OpenSCAD and `pip install numpy scipy trimesh manifold3d networkx shapely rtree`.
OpenSCAD from a snap only sees the home folder, so the work is done in ~/snap when that is there.
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import trimesh
from shapely.geometry import Point

HERE = Path(__file__).resolve().parent
CAD = HERE.parent.parent / "zero-synth/cad"
SOURCE = HERE / "zero-synth-case.scad"
PARTS = ("tub", "lid", "knob")
REFS = ("ref_pi", "ref_plugs", "ref_oled", "ref_encoder", "ref_screws")

ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ask.add_argument("--old", type=Path)
ask.add_argument("--dry", action="store_true")
ask = ask.parse_args()
bad = []


def check(ok, text):
    print("ok  " if ok else "BAD ", text)
    if not ok:
        bad.append(text)


def export(work, part, pose):
    out = work / f"{part}-{pose}.stl"
    run = subprocess.run(["openscad", "-o", out, "-D", f'part="{part}"', "-D", f'pose="{pose}"', work / SOURCE.name],
                         capture_output=True, text=True)
    if run.returncode or not out.exists() or "WARNING" in run.stderr:
        sys.exit(f"OpenSCAD, {part}: {run.stderr}")
    mesh = trimesh.load(out)
    mesh.merge_vertices()
    return mesh


def common(a, b):
    """Volume of the overlap in mm3, and its box."""
    both = trimesh.boolean.intersection([a, b], engine="manifold")
    return (both.volume, both.bounds.round(2).tolist()) if len(both.faces) else (0.0, None)


def ray(mesh, start, way):
    """Distances from start to every surface in that direction."""
    hits = mesh.ray.intersects_location([start], [way])[0]
    return np.sort(np.linalg.norm(hits - np.array(start), axis=1))


snap = Path.home() / "snap/openscad/common"
with tempfile.TemporaryDirectory(dir=snap if snap.is_dir() else None) as work:
    work = Path(work)
    shutil.copy(SOURCE, work)
    jobs = [(p, "print") for p in PARTS] + [(p, "assembly") for p in PARTS + REFS]
    with ThreadPoolExecutor(min(4, os.cpu_count() or 1)) as pool:
        mesh = dict(zip(jobs, pool.map(lambda job: export(work, *job), jobs)))
box = {p: mesh[p, "assembly"] for p in PARTS + REFS}

print("Print files")
size = {}
for p in PARTS:
    m = mesh[p, "print"]
    size[p] = m.extents
    check(m.is_watertight and m.is_winding_consistent and m.body_count == 1 and m.volume > 0,
          f"{p}: one closed body, {' x '.join(f'{v:.1f}' for v in m.extents)} mm, {m.volume / 1000:.1f} cm3")
    check(abs(m.bounds[0]).max() < .001, f"{p}: starts at 0, 0, 0")
    # Anything that hangs flatter than 45 degrees and is not on the bed.
    n, a = m.face_normals, m.area_faces
    hang = (n[:, 2] < -.72) & (m.triangles[:, :, 2].min(1) > .01)
    levels = {float(z): round(float(a[hang & (np.abs(m.triangles_center[:, 2] - z) < .05)].sum()), 1)
              for z in np.unique(m.triangles_center[hang][:, 2].round(1))}
    print("     hangs, by height, mm2:", levels or "nothing")

print("Fit, overlap in mm3")
for a, b in (("tub", "lid"), ("tub", "knob"), ("lid", "knob"), *((r, p) for r in REFS for p in PARTS),
             ("ref_encoder", "ref_pi"), ("ref_encoder", "ref_oled"), ("ref_oled", "ref_pi"), ("ref_screws", "ref_pi")):
    volume, where = common(box[a], box[b])
    if (a, b) == ("ref_screws", "tub"):   # the thread: ring from 2.6 to 3 mm, one mm at a time
        bite = where[1][2] - where[0][2]
        ring = np.pi * (1.5 ** 2 - 1.3 ** 2) * 4 * bite
        check(abs(volume - ring) < .03 * ring, f"screws cut {bite:.1f} mm of thread and touch nothing else: {volume:.1f}, a plain ring is {ring:.1f}")
    else:
        check(volume < .02, f"{a} and {b}: {volume:.3f} {where or ''}")

board = box["ref_pi"]
way = [(0, -1.5, z) for z in np.arange(0, 34, 1.0)] + [(0, y, 0) for y in np.arange(-1.5, 0, .25)]
worst = max(common(box["tub"], board.copy().apply_translation(step))[0] for step in way)
check(worst < .02, f"the board goes down 1.5 mm in front of the wall and then back into its openings: {worst:.3f}")
worst = max(common(box["lid"].copy().apply_translation((0, 0, z)), other)[0]
            for z in np.arange(0, 16, 1.0) for other in (box["tub"], board))
check(worst < .02, f"the lid comes down without touching the box or the board: {worst:.3f}")

print("Openings against the Raspberry Pi drawing")
numbers = dict(re.findall(r"(\w+) = ([\d.]+);", SOURCE.read_text()))
tub, lid = box["tub"], box["lid"]
wall = tub.section([0, 1, 0], [0, 115.9, 0])
flat, to3d = wall.to_2D()
holes = []
for poly in flat.polygons_full:
    for ring in poly.interiors:
        xyz = trimesh.transform_points(np.column_stack([np.array(ring.coords), np.zeros(len(ring.coords))]), to3d)
        holes.append((xyz.min(0), xyz.max(0)))
holes.sort(key=lambda h: h[0][0])
left = 34.0                                     # the PWR end of the board
for (lo, hi), (name, mid) in zip(holes, (("PWR", 54), ("USB", 41.4), ("HDMI", 12.4))):
    x, want = (lo[0] + hi[0]) / 2, left + 65 - mid
    check(abs(x - want) < .02, f"{name}: centre {x:.2f}, drawing {want:.2f}; {hi[0] - lo[0]:.1f} x {hi[2] - lo[2]:.1f} mm, from {lo[2]:.2f} to {hi[2]:.2f} high")
check(len(holes) == 3, f"{len(holes)} openings in the rear wall")
gap = ray(tub, (70, 70, 5.2), (0, 1, 0))[0] - ray(box["ref_pi"], (70, 70, 5.2), (0, 1, 0))[-1]
check(.25 < gap < .35, f"board to rear wall: {gap:.2f} mm")

print("Walls round what changed")


def thinnest(mesh, z, x, y, hole):
    """Least material between a round hole and the next surface, all round, at height z."""
    plane, frame = mesh.section([0, 0, 1], [0, 0, z]).to_2D()
    back = np.linalg.inv(frame)
    middle = Point(trimesh.transform_points([[x, y, z]], back)[0][:2])
    edges = [r for poly in plane.polygons_full for r in (poly.exterior, *poly.interiors)]
    far = sorted(r.distance(middle) for r in edges)
    assert abs(far[0] - hole / 2) < .02, far[:3]
    return far[1] - far[0]


for x, y in ((6.5, 25), (126.5, 25), (6.5, 110.5), (126.5, 110.5)):
    t = min(thinnest(tub, z, x, y, 2.6) for z in (23, 28, 33))
    check(t > 2.4, f"lid screw at {x}, {y}: {t:.2f} mm round the 2.6 mm hole")
    plane = tub.section([0, 0, 1], [0, 0, 12]).to_2D()
    floor = ray(tub, (x + .01, y + .02, -5), (0, 0, 1))
    check(floor[0] == 5 and floor[1] - 5 > 20, f"     closed below: {floor[1] - floor[0]:.1f} mm of plastic")
for name, x, z in (("USB and PWR pocket", 51.3, 7.95), ("HDMI pocket", 79, 8.25)):
    t = ray(tub, (x, 130, z), (0, -1, 0))
    check(t[1] - t[0] > 1.1, f"{name}: {t[1] - t[0]:.2f} mm of wall left at {x}, {z}")
t = thinnest(lid, 37, 95, 45, float(numbers["neck_hole"]))
check(t > 5, f"neck hole {numbers['neck_hole']} mm for a 7 mm neck, {t:.1f} mm to the next opening")
knob = mesh["knob", "assembly"]
plane = knob.section([0, 0, 1], [0, 0, 47]).to_2D()[0].polygons_full[0]
bore = np.array(plane.interiors[0].coords)
check(np.ptp(bore, axis=0).min() < 4.7, f"knob bore {np.ptp(bore, axis=0).max():.2f} mm, {np.ptp(bore, axis=0).min():.2f} mm over the flat, for a shaft of 6 and 4.5")
check(common(knob, box["ref_encoder"])[0] < .001, "the shaft goes in")
turned = box["ref_encoder"].copy()
turned.apply_transform(trimesh.transformations.rotation_matrix(np.radians(15), [0, 0, 1], [95, 45, 0]))
check(common(knob, turned)[0] > .1, "and cannot turn in it: 15 degrees meet the flat")

if ask.old:
    print("Changes against the older files")
    zones = {"tub": {"lid screws": [[(x - 4, y - 4, -1), (x + 4, y + 4, 37)] for x in (6.5, 126.5) for y in (25, 110.5)],
                     "board bosses": [[(34, 85, 1), (99, 115.5, 5)]],
                     "rear openings": [[(38, 115.5, 2.4), (97, 118.1, 14.4)]]},
             "lid": {"neck hole": [[(91, 41, 36), (99, 49, 39)]],
                     "posts, next to the glass": [[(35, 35, 33), (65, 35.7, 36.3)], [(35, 54.3, 33), (65, 55, 36.3)]]},
             "knob": {"bore": [[(88, 38, 39.5), (102, 52, 51.7)]]}}
    for p in PARTS:
        old = trimesh.load(ask.old / f"print_{p}.stl")
        if p != "tub" and old.bounds[0][2] < 1:
            sys.exit("--old wants the files as they were first published, in their place in the box")
        for word, one, two in (("added", box[p], old), ("removed", old, box[p])):
            rest = trimesh.boolean.difference([one, two], engine="manifold")
            text = []
            for name, places in zones[p].items():
                for lo, hi in places:
                    room = trimesh.creation.box(bounds=[lo, hi])
                    inside = common(rest, room)[0]
                    rest = trimesh.boolean.difference([rest, room], engine="manifold")
                    text.append((name, inside))
            sums = {n: round(float(sum(v for m, v in text if m == n)), 1) for n in zones[p]}
            left_over = abs(rest.volume) if len(rest.faces) else 0
            # The circles have other facets than before: a skin of some micrometres.
            check(left_over < 3e-4 * old.volume, f"{p}, {word} mm3: {sums}; anywhere else {left_over:.1f} of {old.volume:.0f}")

total = sum(mesh[p, "print"].volume for p in PARTS) / 1000
print(f"Together {total:.1f} cm3, {total * 1.24:.0f} g of solid PLA")
if bad:
    sys.exit(f"{len(bad)} problems, nothing written")
if not ask.dry:
    for p in PARTS:
        mesh[p, "print"].export(CAD / f"print_{p}.stl")
    with zipfile.ZipFile(CAD / "zero-synth-case.zip", "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in PARTS:
            z.write(CAD / f"print_{p}.stl", f"zero-synth-case/print_{p}.stl")
        z.write(SOURCE, f"zero-synth-case/{SOURCE.name}")
    for f in sorted(CAD.iterdir()):
        print(f"{f.name}: {f.stat().st_size / 1000:.0f} kB")
