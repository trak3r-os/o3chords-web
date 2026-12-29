"""Original Tracker, millimetres. Run from the repository root with Blender 4.3."""

from pathlib import Path
from math import sin, cos, pi, radians
import sys

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :]
out = Path(args[0]).resolve()
out.mkdir(exist_ok=True, parents=True)
width = int(args[1])
screens = {
    "os": "track3r-os/img/pattern.webp",
    "acid": "o3-303/img/home.webp",
    "voice": "o3-voc03er/img/bands.webp",
    "kit": "o3-sdk/img/theme-white.webp",
}
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12 if width < 1400 else 48
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 3
scene.cycles.transparent_max_bounces = 4
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.018
scene.render.film_transparent = True
scene.render.resolution_x = width
scene.render.resolution_y = round(width * 0.65)
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "Standard"
scene.world = bpy.data.worlds.new("studio")
scene.world.color = (0.38, 0.4, 0.43)


def finish(name, color, rough=0.42, metal=0.0, grain=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bs = tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Roughness"].default_value = rough
    bs.inputs["Metallic"].default_value = metal
    if grain:
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 3.5
        tree.links.new(tree.nodes.new("ShaderNodeTexCoord").outputs["Object"], noise.inputs[0])
        bump = tree.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.25
        bump.inputs["Distance"].default_value = 0.026
        tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs[0], bs.inputs["Normal"])
    return mat


panel = finish("powder coat", (0.0165, 0.0175, 0.020), 0.46, 0.34, True)
bottom = finish("tray", (0.016, 0.017, 0.019), 0.48, 0.2)
well = finish("recess", (0.002, 0.002, 0.002), 0.64)
cap = finish("key", (0.028, 0.029, 0.032), 0.38, 0.08, True)
wheel = finish("dial", (0.009, 0.01, 0.012), 0.295, 0.67, True)
pad = finish("silicone", (0.72, 0.73, 0.76), 0.57)
ink = finish("print", (0.83, 0.84, 0.85), 0.56)
black = finish("black print", (0.004, 0.005, 0.006))
colors = [
    finish(name, col)
    for name, col in [
        ("Note", (0.005, 0.72, 0.75)),
        ("Instrument", (0.97, 0.77, 0.25)),
        ("FX1", (0.78, 0.32, 0.74)),
        ("FX2", (0.075, 0.59, 0.93)),
        ("Rec", (0.95, 0.075, 0.09)),
    ]
]


# Coordinates on the face run from the upper left. Top metal surface at z=0.
def xyz(x, y, z):
    return x - 141, 103.5 - y, z


def solid(name, x, y, z, w, h, d, r, edge, mat, n=6):
    verts, faces = [], []
    for zz in [z - d, z]:
        for i, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for j in range(n + 1):
                a = (i + j / n) * pi / 2
                verts.append(((w / 2 - r) * sx + r * cos(a), (h / 2 - r) * sy + r * sin(a), zz - z))
    k = len(verts) // 2
    faces.extend([tuple(reversed(range(k))), tuple(range(k, k * 2))])
    for i in range(k):
        j = (i + 1) % k
        faces.append((i, j, j + k, i + k))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = xyz(x, y, z)
    mesh.materials.append(mat)
    if edge:
        m = obj.modifiers.new("edge", "BEVEL")
        m.width, m.segments, m.angle_limit = edge, 4, 0.65
        m.harden_normals = True
        obj.modifiers.new("normals", "WEIGHTED_NORMAL")
    return obj


def disc(name, x, y, z, diam, d, edge, mat):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=192, radius=diam / 2, depth=d, location=xyz(x, y, z - d / 2)
    )
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)
    m = obj.modifiers.new("turned edge", "BEVEL")
    m.width, m.segments = edge, 5
    m.harden_normals = True
    obj.modifiers.new("normals", "WEIGHTED_NORMAL")
    return obj


font = bpy.data.fonts.load("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf")


def text(label, x, y, z, size, mat=ink, align="LEFT"):
    c = bpy.data.curves.new(label, type="FONT")
    c.body, c.font, c.size, c.align_x = label, font, size, align
    c.resolution_u = 6
    c.materials.append(mat)
    obj = bpy.data.objects.new(label, c)
    scene.collection.objects.link(obj)
    obj.location = xyz(x, y, z)


def stroke(points, mat=ink, weight=0.15, z=4.04):
    c = bpy.data.curves.new("ink", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = weight
    c.bevel_resolution = 2
    s = c.splines.new("POLY")
    s.points.add(len(points) - 1)
    for v, (x, y) in zip(s.points, points):
        v.co = (*xyz(x, y, z), 1)
    c.materials.append(mat)
    scene.collection.objects.link(bpy.data.objects.new("ink", c))


# Stack height including feet and jog wheel: 33 mm.
solid("tray", 141, 103.5, -2.2, 281.5, 206.5, 18.8, 4, 0.85, bottom)
solid("seam", 141, 103.5, -1.85, 280.8, 205.8, 0.55, 3.8, 0.1, well)
solid("face", 141, 103.5, 0, 282, 207, 1.9, 4, 0.36, panel, 12)
for x in [15, 267]:
    for y in [15, 192]:
        disc("foot", x, y, -21, 16, 2, 0.6, well)
disc("mark", 15.1, 9.9, 0.04, 7.1, 0.03, 0.01, ink)
disc("counter", 15.45, 9.8, 0.07, 3.35, 0.03, 0.01, panel)
stroke([(14, 8.25), (14, 12.5), (15.4, 9.4)], panel, 0.38, 0.1)
text("Polyend Tracker", 21.2, 12.4, 0.06, 8.5)

# Jog wheel at lower right, no pointer.
disc("reveal", 224.5, 171.2, 0.14, 47.9, 0.21, 0.08, well)
disc("hub", 224.5, 171.2, 2, 38, 2, 0.5, bottom)
disc("wheel", 224.5, 171.2, 10, 45, 9.3, 0.77, wheel)

for row in range(4):
    for col in range(12):
        x, y = 16.9 + 13.02 * col, 150.85 + 13.02 * row
        solid("pad seat", x, y, 0.07, 10.98, 10.98, 0.18, 0.82, 0.04, well)
        solid("pad", x, y, 1.62, 10.2, 10.2, 1.78, 0.62, 0.45, pad)


def key(x, y, mat=cap):
    solid("socket", x, y, 0.085, 16.05, 16.05, 0.2, 0.63, 0.05, well)
    solid("stem", x, y, 2, 13, 13, 2, 0.45, 0.2, well)
    solid("cap", x, y, 4, 15.05, 15.05, 3.58, 0.64, 0.37, mat)


for i in range(8):
    key(20.9 + i * 19.29, 123.9)
rows = [
    ["Instrument|Parameters", "Perform", "File", "Config", "Master"],
    ["Sample|Loader", "Sample|Playback", "Sample|Editor", "Sample|Recorder", "Song"],
    ["Note", "Instrument", "FX1", "FX2", "Pattern"],
    ["Play", "Copy", "Insert", "Up", "Delete"],
    ["Rec", "Shift", "Left", "Down", "Right"],
]
arrows = {"Right": 0, "Down": pi / 2, "Left": pi, "Up": -pi / 2}
for j, row in enumerate(rows):
    for i, label in enumerate(row):
        x, y = 185.42 + i * 19.27, [26.55, 45.84, 65.13, 104.62, 123.91][j]
        accent = j == 2 and i < 4
        key(x, y, colors[i] if accent else colors[4] if label == "Rec" else cap)
        if label in arrows:
            a = arrows[label]
            stroke(
                [
                    (x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a))
                    for u, v in [(-1.7, 0), (1.6, 0), (0.25, -1.36), (1.6, 0), (0.25, 1.36)]
                ]
            )
        else:
            for n, line in enumerate(reversed(label.split("|"))):
                text(line, x - 6.15, y + 5.15 - 2.74 * n, 4.045, 2.92, black if accent else ink)
            if label in ("Copy", "Insert", "Delete"):
                text(
                    {"Copy": "Paste", "Insert": "Home", "Delete": "Backspace"}[label],
                    x + 6.03,
                    y - 3.58,
                    4.045,
                    2.85,
                    ink,
                    "RIGHT",
                )
            if label == "Rec":
                stroke(
                    [
                        (x + u, y + v)
                        for u, v in [
                            (-6.9, 2.2),
                            (0.66, 2.2),
                            (0.66, 6.55),
                            (-6.9, 6.55),
                            (-6.9, 2.2),
                        ]
                    ],
                    weight=0.095,
                )

# Active display fitted to the original aperture with the full framebuffer visible.
solid("window", 88.6, 63, 0.25, 156.3, 88.4, 0.5, 1.22, 0.22, well)
solid(
    "glass",
    88.6,
    63,
    0.49,
    154.8,
    86.9,
    0.36,
    0.98,
    0.17,
    finish("glass", (0.003, 0.003, 0.005), 0.155),
)
bpy.ops.mesh.primitive_plane_add(size=1, location=xyz(88.6, 63, 0.51))
screen = bpy.context.object
screen.scale = (143, 85.8, 1)
lcd = finish("LCD", (0.001, 0.001, 0.002), 0.32)
screen.data.materials.append(lcd)
nt = lcd.node_tree
tex = nt.nodes.new("ShaderNodeTexImage")
bs = nt.nodes.get("Principled BSDF")
nt.links.new(tex.outputs["Color"], bs.inputs["Emission Color"])
bs.inputs["Emission Strength"].default_value = 1.05
bs.inputs["Specular IOR Level"].default_value = 0.11


def look(obj, at=(0, 0, 0)):
    obj.rotation_euler = (Vector(at) - obj.location).to_track_quat("-Z", "Y").to_euler()


def light(pos, w, h, power, color=(1, 1, 1)):
    bpy.ops.object.light_add(type="AREA", location=pos)
    ob = bpy.context.object
    look(ob)
    ob.data.shape = "RECTANGLE"
    ob.data.size, ob.data.size_y = w, h
    ob.data.energy = power
    ob.data.color = color


light((-310, -180, 410), 320, 245, 408000, (1, 0.975, 0.945))
light((200, 370, 370), 430, 105, 395000, (0.87, 0.93, 1))
light((265, 695, 410), 480, 54, 225000)
light((-350, 45, 145), 42, 280, 72000)
light((390, -170, 165), 90, 270, 124000)
light((-230, 350, 90), 380, 22, 63000, (0.91, 0.94, 1))
bpy.ops.mesh.primitive_plane_add(size=4000, location=(0, 0, -23))
floor = bpy.context.object
# Soft contact shadow for a transparent asset on any of the site's backgrounds.
# Distance from a rounded rectangle, measured in the same units as the body.
shadow = bpy.data.materials.new("shadow")
shadow.use_nodes = True
tree = shadow.node_tree


def node(kind):
    return tree.nodes.new("ShaderNode" + kind)


def connect(source, target, i):
    if isinstance(source, (float, int)):
        target.inputs[i].default_value = source
    else:
        tree.links.new(source, target.inputs[i])


def calc(op, a, b):
    m = node("Math")
    m.operation = op
    connect(a, m, 0)
    connect(b, m, 1)
    return m.outputs[0]


coords = node("TexCoord")
split = node("SeparateXYZ")
connect(coords.outputs["Object"], split, 0)


def distance(a, extent, offset):
    s = calc("ABSOLUTE", calc("SUBTRACT", a, offset), 0)
    h = calc("MAXIMUM", calc("SUBTRACT", s, extent), 0)
    return calc("MULTIPLY", h, h)


squared = calc("ADD", distance(split.outputs[0], 127, 4), distance(split.outputs[1], 89, -1))
ramp = node("ValToRGB")
connect(calc("DIVIDE", calc("SQRT", squared, 0), 52), ramp, 0)
ramp.color_ramp.interpolation = "B_SPLINE"
for dist, value in [
    (0, 0.82),
    (10, 0.7),
    (16, 0.43),
    (21, 0.21),
    (29, 0.092),
    (40, 0.012),
    (52, 0),
]:
    el = (
        ramp.color_ramp.elements[0]
        if not dist
        else ramp.color_ramp.elements[-1] if dist == 52 else ramp.color_ramp.elements.new(dist / 52)
    )
    el.color = (1 - value, 1 - value, 1 - value, 1.0)
transparent = node("BsdfTransparent")
connect(ramp.outputs[0], transparent, 0)
connect(transparent.outputs[0], tree.nodes.get("Material Output"), 0)
floor.data.materials.append(shadow)
floor.visible_shadow = False

bpy.ops.object.camera_add(location=(-330, -920, 790))
scene.camera = cam = bpy.context.object
cam.data.lens = 115
cam.data.clip_end = 5000
look(cam, (0, 0, -17))
for key in args[2:]:
    tex.image = bpy.data.images.load(str(Path(screens[key]).resolve()))
    scene.render.filepath = str(out / (key + ".png"))
    bpy.ops.render.render(write_still=True)
