"""Villa 21 · salón comedor. Reconstrucción de la propuesta de la página 65.

Ejecutar con Python 3.13 + bpy==5.1.1 + Pillow, o con Blender 5.1:
    python scene.py
    python scene.py --width 1536 --samples 12 --output /tmp/salon-prueba.jpg
    python scene.py --view planta --width 1100 --output planta-mobiliario.jpg
    python scene.py --view acceso --width 1650 --samples 48 --output modelo-acceso.jpg
    python scene.py --view porche --width 1650 --samples 48 --output modelo-inverso.jpg
    blender -b -P scene.py -- --width 5120 --samples 80

Unidades en metros. Origen en el centro de la sala a nivel del pavimento. +Y mira
al jardín, −X a la chimenea. Planta acotada: crujía 6,05 × 7,00 m. Interior
estimado por proporciones de las caras del muro en el plano: 5,60 × 6,63 m.
Hueco centrado de 2,60 × 2,18 m, techo a 2,68 m, muebles, puertas, terraza y
carpinterías son aproximaciones para visualizar la distribución; medir en obra.
Las puertas interiores se representan cerradas. La puerta de acceso es doble y
acristalada según IMG_2963. La de cocina es una interpretación de la planta.
El cerramiento del jardín y el porche siguen las imágenes de la visita. El fondo
de árboles se obtiene de la propia foto cesped.jpg. La pantalla de la TV está apagada.

Referencias relativas a la raíz del proyecto:
  plans/dimensioned-floor-plans.jpg, planta baja, recorte 245,130,608,743
  site/walkthroughs/IMG_2962.mp4 @ 00:01, 00:10.6, 00:21.6, 00:48 y 01:36
  site/walkthroughs/IMG_2963.mp4 @ 00:00
  site/photos/building-survey/{page-31-image147,page-24-image119,page-20-image100}.jpg
  site/photos/appraisal/page-33-im41.jpg
  site/video-stills/garden-porch/{cesped,vuelta}.jpg
  design/dossier-images/current/page-65-01.png (mobiliario y acabados finales)
  materials/terra/2B-ta018-official.webp (muestra de color, formato TA018 17 × 15 cm)

La panorámica coloca el ojo en (−0,42, −0,19, 1,55). En el JPEG equirectangular
completo U=0,5 mira al porche, U=0,25 a chimenea, U=0,75 al sofá y la costura
U=0/1 al comedor. La línea del horizonte es V=0,5.
Las vistas rectilíneas usan objetivo de 24 mm con sensor de 36 mm (73,7°
horizontales), ojo a 1,56 m. Acceso: (1,66, −3,235), 8 cm dentro de la
puerta de cocina cerrada. Inverso: (0,04, 3,225), junto a la corredera.
"""

import argparse
import json
import math
import random
import sys
from contextlib import contextmanager
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
rng = random.Random(21065)
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--width", type=int, default=5120)
parser.add_argument("--samples", type=int, default=80)
parser.add_argument("--sin-pufs", action="store_true")
parser.add_argument("--camera", choices=("centro", "umbral", "corredera"), default="centro")
parser.add_argument("--finish-mask", action="store_true",
                    help="Guarda la máscara del pavimento y de la pared del comedor.")
parser.add_argument("--neutral-light", action="store_true",
                    help="Genera la panorámica de referencia para comparar pinturas bajo luz neutra.")
parser.add_argument("--paint-mask", action="store_true",
                    help="Renderiza solo las superficies de pintura, con los objetos en su posición.")
parser.add_argument(
    "--view",
    choices=(
        "pano",
        "acceso",
        "porche",
        "chimenea",
        "cine-sofa",
        "cine-detalle",
        "sofa",
        "comedor",
        "planta",
        "mesa-planta",
        "mesa-pano",
        "mesa-salon",
        "mesa-jardin",
    ),
    default="pano",
)
parser.add_argument("--output", type=Path)
parser.add_argument("--cabinet-height", type=int, default=38)
parser.add_argument("--cpu", action="store_true")
parser.add_argument(
    "--porch-layout",
    choices=("actual", "lateral", "madera", "vacio"),
    default="lateral",
)
parser.add_argument(
    "--floor-pass",
    action="store_true",
    help="Guarda la máscara y las coordenadas del suelo del porche junto a la vista.",
)
args = parser.parse_args(
    sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
)
porch_study = args.view.startswith("mesa-")
cinema = args.view.startswith("cine-")
if args.floor_pass and not porch_study:
    parser.error("--floor-pass requiere una vista mesa-*")
if args.neutral_light and not cinema and (args.paint_mask or args.finish_mask or args.view != "pano" or args.camera == "centro"):
    parser.error("--neutral-light requiere una vista de cine o una panorámica de estudio")
if args.paint_mask and (args.finish_mask or not (args.view == "mesa-pano" or (args.view == "pano" and args.camera != "centro"))):
    parser.error("--paint-mask requiere una panorámica del porche, del umbral o de la corredera")
if args.output is None:
    if cinema:
        suffix = "-sin" if args.sin_pufs and args.view == "cine-sofa" else ""
        if args.neutral_light:
            suffix += "-neutra"
        args.output = HERE / "cine" / f"{args.view}-{args.cabinet_height}{suffix}.jpg"
    elif porch_study:
        suffix = "" if args.porch_layout == "lateral" else "-" + args.porch_layout
        args.output = (
            HERE.parents[1]
            / "garden-porch"
            / "mesa-lateral"
            / f"{args.view}{suffix}.jpg"
        )
    elif args.sin_pufs or args.finish_mask or args.camera != "centro":
        name = args.camera if args.view == "pano" else args.view
        layout = "sin" if args.sin_pufs else "con"
        suffix = "-neutra" if args.neutral_light else ""
        args.output = HERE / "estudio" / f"{name}-{layout}{suffix}.jpg"
    elif args.view == "sofa":
        args.output = HERE / "modelo-sofa.jpg"
    else:
        args.output = HERE / "salon-360.jpg"

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
basis = Matrix.Identity(4)


def linear(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def color(h):
    if isinstance(h, str):
        h = tuple(int(h[k : k + 2], 16) / 255 for k in (0, 2, 4))
    return (*[linear(v) for v in h], 1.0)


def mat(name, a, b=None, typ=None, rough=0.54, axis="x", metal=0, emission=0):
    m = bpy.data.materials.new(name)
    m.diffuse_color = color(a)
    m.use_nodes = True
    nd = m.node_tree.nodes
    lk = m.node_tree.links.new
    p = nd.get("Principled BSDF")
    p.inputs["Base Color"].default_value = color(a)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emission:
        p.inputs["Emission Color"].default_value = color(a)
        p.inputs["Emission Strength"].default_value = emission
    if not b:
        return m
    tc = nd.new("ShaderNodeTexCoord")
    vector = tc.outputs["Object"]

    def noise(scale, detail, vec):
        n = nd.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = detail
        lk(vec, n.inputs["Vector"])
        return n

    def scaled(vec, factors):
        n = nd.new("ShaderNodeVectorMath")
        n.operation = "MULTIPLY"
        lk(vec, n.inputs[0])
        n.inputs[1].default_value = factors
        return n.outputs[0]

    if typ == "wood":
        factor = {"x": (1.7, 30, 39), "y": (30, 1.7, 39), "z": (30, 39, 1.7)}[axis]
        n = noise(1, 3.8, scaled(vector, factor))
        n.inputs["Distortion"].default_value = 0.36
        n2 = noise(3.5, 2, scaled(vector, factor))
        p.inputs["Coat Weight"].default_value = 0.13
    elif typ == "cloth":
        n = noise(15, 3.1, vector)
        n2 = noise(475, 2, vector)
        p.inputs["Sheen Weight"].default_value = 0.36
        p.inputs["Sheen Roughness"].default_value = 0.68
        # Dos direcciones de hilo más las motas finas del lino. La coordenada
        # local conserva el tejido cuando se gira un cojín.
        warp = noise(1, 2.4, scaled(vector, (220, 34, 170)))
        weft = noise(1, 2.2, scaled(vector, (29, 255, 190)))
        fibre = nd.new("ShaderNodeMath")
        fibre.operation = "MULTIPLY"
        lk(warp.outputs["Fac"], fibre.inputs[0])
        lk(weft.outputs["Fac"], fibre.inputs[1])
    else:
        n = noise(3.6, 3, vector)
        n2 = noise(210, 2, vector)
    ramp = nd.new("ShaderNodeValToRGB")
    r = ramp.color_ramp
    r.elements[0].position = 0.16
    r.elements[0].color = color(a)
    r.elements[1].position = 0.85
    r.elements[1].color = color(b)
    lk(n.outputs["Fac"], ramp.inputs["Fac"])
    lk(ramp.outputs["Color"], p.inputs["Base Color"])
    bump = nd.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.20 if typ == "cloth" else 0.14
    bump.inputs["Distance"].default_value = 0.00095 if typ == "cloth" else 0.00125
    lk(fibre.outputs[0] if typ == "cloth" else n2.outputs["Fac"], bump.inputs["Height"])
    lk(bump.outputs[0], p.inputs["Normal"])
    return m


wall_tones = ("efefef", "f9f9f9") if args.neutral_light else ("e8e2d5", "f5f0e5")
ceiling_tones = ("efefef", "f9f9f9") if args.neutral_light else ("f5f1e8", "fcf9ef")
plaster = mat("Estuco", *wall_tones, rough=0.79)
ceiling = mat("Techo de yeso", *ceiling_tones, rough=0.86)
trim = mat("Carpintería · blanco satinado", "eee9df", rough=0.36)
door_paint = mat("Puertas · Neutral White", "f4f4f4", rough=0.36)
stone = mat("Caliza clara · frente de chimenea", "d5c9b5", "f7e9d8", rough=0.49)
grout = mat("Junta cálida de 2 mm", "c1a28d", rough=0.85)
wood = {
    a: mat("Roble aceitado · " + a, "795130", "b88e60", "wood", 0.39, a) for a in "xyz"
}
woodlight = {
    a: mat("Haya curvada · " + a, "8d633d", "c59a6a", "wood", 0.38, a) for a in "xyz"
}
linen = mat("Lino marfil", "c9baa5", "ecdfc9", "cloth", 0.8)
piping = mat("Vivo del tapizado crudo", "c7b9a2", "e7dcc6", "cloth", 0.76)
sage_dark = mat("Hilo del puf oliva", "726a40", rough=0.82)
curtain = mat("Cortinas de lino natural", "cdbb9e", "e6d7bf", "cloth", 0.81)
shade = mat("Pantalla de lino", "dfc9aa", "eedec6", "cloth", 0.75)
brass = mat("Latón envejecido", "aa8752", rough=0.32, metal=0.72)
black = mat("Grafito", "282b2a", rough=0.36, metal=0.35)
screen = mat("Cristal ahumado · TV en reposo", "181e1c", rough=0.12, metal=0.32)
bark = mat("Ramas", "62523b", "97836a", "wood", 0.83, "z")
leaf = [
    mat("Hoja de olivo " + str(i), v, rough=0.52)
    for i, v in enumerate(["505c36", "69754b", "424f31", "707b57", "55643b"])
]
canemat = mat("Rejilla de ratán", "ac8654", "d8b27e", "wood", 0.62)
weave = mat("Mimbre", "aa7845", "d4a976", "wood", 0.6)
earthen = mat("Cerámica arena", "c8af8f", "e3ccb1", rough=0.48)
bookm = [
    mat("Encuadernación " + str(i), h, rough=0.72)
    for i, h in enumerate(
        ["e0d6bf", "c1b09a", "9a927f", "7e8271", "b99a73", "e8dfd3", "b7a291"]
    )
]
paper = mat("Cantos de papel", "dfd4bb", "f4ecd8", rough=0.87)


def photographed_relief(name, source, bounds, rotate=False):
    """Seamless scalar detail from the study; discard its illumination and color cast."""
    from PIL import Image, ImageChops, ImageFilter
    import numpy as np

    with Image.open(HERE.parent / "images" / source) as study:
        cut = study.crop(bounds).convert("L")
    if rotate:
        cut = cut.transpose(Image.Transpose.ROTATE_90)
    detail = ImageChops.subtract(cut, cut.filter(ImageFilter.GaussianBlur(24)), offset=128)
    values = np.asarray(detail, dtype=np.float32)
    lo, hi = np.percentile(values, [2, 98])
    values = np.clip(.13 + .74 * (values - lo) / max(hi - lo, 1), 0, 1)
    mirrored = np.concatenate((values, values[:, ::-1]), axis=1)
    mirrored = np.concatenate((mirrored, mirrored[::-1]), axis=0)
    rgba = np.ones((*mirrored.shape, 4), dtype=np.float32)
    rgba[:, :, :3] = mirrored[:, :, None]
    image = bpy.data.images.new(name, width=rgba.shape[1], height=rgba.shape[0])
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image


def photo_material(name, sample, tones, repeat, roughness, depth, axis="x", fabric=False):
    material = mat(name, tones[0], rough=roughness)
    nodes = material.node_tree.nodes
    link = material.node_tree.links.new
    shader = nodes.get("Principled BSDF")
    coords = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    # Local object coordinates are metres; for timber the long grain follows
    # the rail or panel, independent of how that piece is placed in the room.
    link(coords.outputs["Object"], mapping.inputs["Vector"])
    if axis == "z":
        mapping.inputs["Rotation"].default_value.y = pi / 2
    elif axis == "y":
        mapping.inputs["Rotation"].default_value.z = -pi / 2
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = sample
    texture.projection = "BOX"
    texture.projection_blend = .12
    scale = nodes.new("ShaderNodeVectorMath")
    scale.operation = "MULTIPLY"
    scale.inputs[1].default_value = tuple(1 / size for size in repeat)
    link(mapping.outputs["Vector"], scale.inputs[0])
    link(scale.outputs[0], texture.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    for stop, tone in zip(ramp.color_ramp.elements, tones):
        stop.color = color(tone)
    link(texture.outputs["Color"], ramp.inputs["Fac"])
    link(ramp.outputs["Color"], shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .18
    bump.inputs["Distance"].default_value = depth
    link(texture.outputs["Color"], bump.inputs["Height"])
    link(bump.outputs["Normal"], shader.inputs["Normal"])
    if fabric:
        shader.inputs["Sheen Weight"].default_value = .25
    return material


oak_sample = photographed_relief("Veta · testero de la mesa de centro", "interior.webp", (600,821,775,930), True)
cream_sample = photographed_relief("Trama · brazo del sofá", "interior.webp", (32,785,208,920))
olive_sample = photographed_relief("Trama · paño del puf", "sofa.webp", (1333,753,1404,826))
oak = {axis: photo_material("Roble de la propuesta · " + axis, oak_sample, ("966a45", "bf9165"),
                           (.62,.32,.32), .49, .00055, axis) for axis in "xyz"}
upholstery = photo_material("Lino crema · sofá y butaca", cream_sample, ("c7b59d","e1d3bf"),
                            (.20,.20,.20), .84, .00048, fabric=True)
olive = photo_material("Tejido oliva · pufs y cojines", olive_sample, ("676035","82784b"),
                       (.16,.16,.16), .87, .00052, fabric=True)


@contextmanager
def frame(x=0, y=0, z=0, rot=0):
    global basis
    old = basis
    basis = old @ Matrix.Translation(Vector((x, y, z))) @ Matrix.Rotation(rot, 4, "Z")
    try:
        yield
    finally:
        basis = old


def transform(o, loc, rot=(0, 0, 0)):
    o.matrix_world = (
        basis @ Matrix.Translation(Vector(loc)) @ Euler(rot).to_matrix().to_4x4()
    )
    return o


def mesh(name, verts, faces, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    if m:
        me.materials.append(m)
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return transform(o, loc, rot)


def bevel(o, amount, segs=3):
    if amount > 0:
        mod = o.modifiers.new("Canto suavizado", "BEVEL")
        mod.width = amount
        mod.segments = segs
        mod = o.modifiers.new("Normales de las caras", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
    return o


def box(name, loc, dim, m, edge=0.006, rot=(0, 0, 0)):
    a, b, c = [v / 2 for v in dim]
    vs = [
        (-a, -b, -c),
        (a, -b, -c),
        (a, b, -c),
        (-a, b, -c),
        (-a, -b, c),
        (a, -b, c),
        (a, b, c),
        (-a, b, c),
    ]
    fs = [
        (3, 2, 1, 0),
        (4, 5, 6, 7),
        (0, 1, 5, 4),
        (1, 2, 6, 5),
        (2, 3, 7, 6),
        (3, 0, 4, 7),
    ]
    return bevel(mesh(name, vs, fs, m, loc, rot), edge, 4 if edge > 0.02 else 3)


def curves(name, lines, m, r=0.006, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = 1
    cu.bevel_depth = r
    cu.bevel_resolution = 2
    cu.resolution_u = 1
    for line in lines:
        if len(line) < 2:
            continue
        sp = cu.splines.new("POLY")
        sp.points.add(len(line) - 1)
        for a, b in zip(sp.points, line):
            a.co = (*b, 1)
        sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new(name, cu)
    sc.collection.objects.link(o)
    o.data.materials.append(m)
    o.matrix_world = basis.copy()
    return o


def turned(name, loc, profile, m, segments=40, rot=(0, 0, 0)):
    vs = []
    fs = []
    for z, r in profile:
        for i in range(segments):
            t = 2 * pi * i / segments
            vs.append((r * cos(t), r * sin(t), z))
    for j in range(len(profile) - 1):
        for i in range(segments):
            k = j * segments + i
            l = j * segments + (i + 1) % segments
            fs.append((k, l, l + segments, k + segments))
    fs.append(tuple(reversed(range(segments))))
    fs.append(tuple(range(len(vs) - segments, len(vs))))
    return mesh(name, vs, fs, m, loc, rot, True)


def rod(name, a, b, r1, r2, m):
    v = Vector(b) - Vector(a)
    return turned(
        name,
        a,
        [(0, r1), (v.length * 0.04, r1), (v.length * 0.96, r2), (v.length, r2)],
        m,
        12,
        v.to_track_quat("Z", "Y").to_euler(),
    )


def rounded_loop(w, d, r, z, n=7):
    pts = []
    for cx, cy, k in [
        (w / 2 - r, d / 2 - r, 0),
        (-w / 2 + r, d / 2 - r, 1),
        (-w / 2 + r, -d / 2 + r, 2),
        (w / 2 - r, -d / 2 + r, 3),
    ]:
        for j in range(n):
            t = k * pi / 2 + j * pi / 2 / (n - 1)
            pts.append((cx + r * cos(t), cy + r * sin(t), z))
    return pts


# Superelipsoides con superficie cosida. Las costuras y las costillas se
# construyen en las mismas coordenadas que el tejido.
def cloth_form(name, loc, dim, m, rot=(0, 0, 0), shape=(0.40, 0.42), seam=None, seed=1):
    a, b, c = [v / 2 for v in dim]
    en, ew = shape

    def sp(x, p):
        return math.copysign(abs(x) ** p, x)

    def point(lat, lon):
        h = sp(cos(lat), en)
        X = h * sp(cos(lon), ew)
        Y = h * sp(sin(lon), ew)
        Z = sp(sin(lat), en)
        f = (
            1
            + 0.009 * sin(3 * lon + seed) * cos(lat) ** 2
            + 0.005 * sin(9 * lon + 1.5 * seed) * sin(2 * lat) ** 2
        )
        return (
            a * X * f,
            b * Y * f,
            c * Z * (1 + 0.013 * sin(4 * lon + seed) * cos(lat) ** 3),
        )

    n, k = 64, 28
    verts = [(0, 0, -c)]
    faces = []
    for j in range(1, k):
        for i in range(n):
            verts.append(point(-pi / 2 + pi * j / k, 2 * pi * i / n))
    for i in range(n):
        faces.append((0, 1 + (i + 1) % n, 1 + i))
    for j in range(k - 2):
        for i in range(n):
            h = 1 + j * n + i
            v = 1 + j * n + (i + 1) % n
            faces.append((h, v, v + n, h + n))
    pole = len(verts)
    verts.append((0, 0, c))
    for i in range(n):
        faces.append((pole - n + i, pole - n + (i + 1) % n, pole))
    o = mesh(name, verts, faces, m, loc, rot, True)
    if seam:
        M = Matrix.Translation(Vector(loc)) @ Euler(rot).to_matrix().to_4x4()
        for lat in seam[1]:
            curves(
                "Bordón · " + name,
                [[tuple(M @ Vector(point(lat, 2 * pi * i / 128))) for i in range(128)]],
                seam[0],
                0.0022,
                True,
            )
    return o


def sewn_pillow(name, loc, width, height, thickness, material, rotation):
    """Two filled fabric faces stitched along the pinched, four-corner silhouette."""
    segments = 30
    verts, faces = [], []

    def point(u, v, side):
        # The top settles in the middle; the stuffed corners and the welt stay distinct.
        x = .5 * width * u * (.935 + .065 * abs(v)**2)
        z = .5 * height * v * (.875 + .125 * abs(u)**2)
        fullness = max(0, (1-u*u)*(1-v*v))**.47
        # The close-up shows small diagonal compression folds near the two
        # lower corners and a shallow crease below the upper stitched edge.
        lower = math.exp(-((v+.76)/.26)**2)
        corner = math.exp(-((abs(u)-.73+.32*(v+.77))/.075)**2)
        crease = .006 * math.exp(-((v-.82+.06*u)/.08)**2)
        y = side * fullness * (thickness*.5 - lower*corner*.027 - crease)
        z -= .008 * (1-u*u) * max(0,v)**2
        return (x, y, z)
    for side in (-1, 1):
        indices = {}
        for j in range(segments + 1):
            for i in range(segments + 1):
                edge = i in (0,segments) or j in (0,segments)
                if side == 1 and edge:
                    indices[i,j] = j*(segments+1)+i
                else:
                    indices[i,j] = len(verts)
                    verts.append(point(2*i/segments-1, 2*j/segments-1, side))
        for j in range(segments):
            for i in range(segments):
                face = (indices[i,j],indices[i+1,j],indices[i+1,j+1],indices[i,j+1])
                faces.append(face if side == -1 else tuple(reversed(face)))
    mesh(name, verts, faces, material, loc, rotation, True)
    pose = Matrix.Translation(Vector(loc)) @ Euler(rotation).to_matrix().to_4x4()
    rim = [-1 + 2*i/segments for i in range(segments)]
    path = [(u,-1) for u in rim] + [(1,v) for v in rim] + [(-u,1) for u in rim] + [(-1,-v) for v in rim]
    curves(name+" · costura", [[tuple(pose @ Vector(point(u,v,1))) for u,v in path]],
           material, .0017, True)


# Sail-like open fabric curtains, pleated at the heading and softened near the hem.
def drape(x, w):
    n, h = 112, 28
    vs = []
    fs = []
    base = 2.57
    for j in range(h + 1):
        v = j / h
        for i in range(n + 1):
            u = i / n
            t = 2 * pi * u * 9 + v * 0.18 * sin(u * 8 + 3 * v)
            xx = x + (u - 0.5) * w * (0.91 + 0.15 * v) + 0.012 * v * v * sin(u * 4)
            yy = (
                3.10
                + (0.046 + 0.030 * v) * sin(t)
                + 0.018 * cos(2 * t + 0.45)
                + 0.013 * sin(v * 4 + u * 5)
            )
            zz = base - v * (base - 0.026) + v**6 * 0.012 * sin(t + 0.2)
            vs.append((xx, yy, zz))
    for j in range(h):
        for i in range(n):
            k = j * (n + 1) + i
            fs.append((k, k + 1, k + n + 2, k + n + 1))
    o = mesh("Cortina de lino plegada", vs, fs, curtain, smooth=True)
    s = o.modifiers.new("Espesor de lino", "SOLIDIFY")
    s.thickness = 0.0025
    lines = [[vs[j * (n + 1) + i] for j in range(h + 1)] for i in [1, n - 1]]
    curves("Dobladillo de lino", lines, curtain, 0.002)


W, D, H = 5.60, 6.63, 2.68
X, Y = W / 2, D / 2
box("Base de juntas de arcilla", (0, 0, -0.041), (W + 0.10, D + 0.10, 0.08), grout, 0)
# Se recorta el interior de la pieza aislada de la fotografía oficial, sin
# fondo ni junta. UV local por baldosa. Las 2 dimensiones proceden de TA018.
swatch = bpy.data.images.load(str(ROOT / "materials/terra/2B-ta018-official.webp"))
clay = mat("TERRA TA018 · 2B", "d8ac90", "e2c3ad", rough=0.66)
nodes = clay.node_tree.nodes
links = clay.node_tree.links.new
tc = nodes.new("ShaderNodeTexCoord")
tex = nodes.new("ShaderNodeTexImage")
tex.image = swatch
links(tc.outputs["UV"], tex.inputs["Vector"])
p = nodes.get("Principled BSDF")
attr = nodes.new("ShaderNodeAttribute")
attr.attribute_name = "matiz"
mix = nodes.new("ShaderNodeMixRGB")
mix.blend_type = "MULTIPLY"
mix.inputs[0].default_value = 1
links(tex.outputs["Color"], mix.inputs[1])
links(attr.outputs["Color"], mix.inputs[2])
links(mix.outputs[0], p.inputs["Base Color"])
vs = []
faces = []
uvs = []
vals = []
for row in range(-28, 29):
    cy = row * 0.1275
    for col in range(-22, 23):
        cx = (col + 0.5 * (row % 2)) * 0.15
        if abs(cx) > X + 0.075 or abs(cy) > Y + 0.085:
            continue
        base = len(vs)
        local = []
        phase = rng.randrange(6)
        tint = rng.uniform(0.91, 1.045)
        uz = rng.uniform(-0.016, 0.016)
        vz = rng.uniform(-0.017, 0.017)
        for rad, z in [(1, -0.002), (0.992, 0.002), (0.983, 0.0037)]:
            for i in range(6):
                a = pi / 2 + i * pi / 3
                xx = 0.075 * cos(a) / cos(pi / 6)
                yy = 0.085 * sin(a)
                vs.append((cx + xx * rad, cy + yy * rad, z))
                q = pi / 2 + (i + phase) * pi / 3
                # Isolated hexagon occupies the right side of the official still.
                local.append((0.646 + 0.108 * cos(q) + uz, 0.513 + 0.126 * sin(q) + vz))
        for layer in (0, 1):
            for i in range(6):
                ids = (
                    layer * 6 + i,
                    layer * 6 + (i + 1) % 6,
                    (layer + 1) * 6 + (i + 1) % 6,
                    (layer + 1) * 6 + i,
                )
                faces.append(tuple(base + k for k in ids))
                uvs.extend(local[k] for k in ids)
        ids = tuple(range(12, 18))
        faces.append(tuple(base + k for k in ids))
        uvs.extend(local[k] for k in ids)
        vals.extend([tint] * 18)
tiles = mesh("Pavimento · hexágonos cerámicos individuales", vs, faces, clay)
uv = tiles.data.uv_layers.new()
uv.data.foreach_set("uv", [x for v in uvs for x in v])
at = tiles.data.color_attributes.new(name="matiz", type="FLOAT_COLOR", domain="POINT")
at.data.foreach_set("color", [q for v in vals for q in (v, v, v, 1.0)])
# Volumen y molduras. Los huecos son partes del propio muro.
for s in (-1, 1):
    box("Pared longitudinal", (s * (X + 0.09), 0, H / 2), (0.18, D + 0.3, H), plaster)
for a, b in [(-X, -1.30), (1.30, X)]:
    box("Muro jardín", ((a + b) / 2, Y + 0.09, H / 2), (b - a, 0.18, H), plaster)
box("Dintel jardín", (0, Y + 0.09, (H + 2.18) / 2), (2.62, 0.18, H - 2.18), plaster)
halls = (-1.83, -0.55)
kit = (1.17, 1.86)
for a, b in [(-X, halls[0]), (halls[1], kit[0]), (kit[1], X)]:
    box("Pared comedor", ((a + b) / 2, -Y - 0.09, H / 2), (b - a, 0.18, H), plaster)
for a, b in [halls, kit]:
    box(
        "Dintel interior",
        ((a + b) / 2, -Y - 0.09, (H + 2.07) / 2),
        (b - a, 0.18, H - 2.07),
        plaster,
    )
box("Techo continuo", (0, 0, H + 0.05), (W + 0.36, D + 0.36, 0.10), ceiling)
for s in (-1, 1):
    for inward, z, t, h in [
        (0.010, 0.060, 0.023, 0.12),
        (0.018, 0.122, 0.022, 0.019),
    ]:
        box("Rodapié longitudinal", (s * (X - inward), 0, z), (t, D, h), trim, 0.005)
    for inward, z, t, h in [
        (0.018, H - 0.075, 0.037, 0.075),
        (0.036, H - 0.043, 0.052, 0.044),
        (0.058, H - 0.019, 0.078, 0.028),
    ]:
        box("Cornisa de pared longitudinal", (s * (X - inward), 0, z), (t, D, h), plaster, 0.005)
        box("Cornisa de pared corta", (0, s * (Y - inward), z), (W, t, h), plaster, 0.005)
for yy, spans in [
    (Y, [(-X, -1.30), (1.30, X)]),
    (-Y, [(-X, halls[0]), (halls[1], kit[0]), (kit[1], X)]),
]:
    for a, b in spans:
        for h, z, t in [(0.12, 0.06, 0.025), (0.018, 0.121, 0.032)]:
            box(
                "Rodapié",
                ((a + b) / 2, yy - math.copysign(t / 2, yy), z),
                (b - a, t, h),
                trim,
            )
# Distribuidor: vidrio claro a un vestíbulo representado sólo en lo visible.
glass = bpy.data.materials.new("Cristal transparente con reflexión tenue")
glass.use_nodes = True
nd = glass.node_tree.nodes
ln = glass.node_tree.links.new
out = nd.get("Material Output")
tr = nd.new("ShaderNodeBsdfTransparent")
gl = nd.new("ShaderNodeBsdfGlossy")
gl.inputs["Roughness"].default_value = 0.045
mx = nd.new("ShaderNodeMixShader")
mx.inputs[0].default_value = 0.022
ln(tr.outputs[0], mx.inputs[1])
ln(gl.outputs[0], mx.inputs[2])
ln(mx.outputs[0], out.inputs[0])


def door(a, b, dual):
    yy = -Y + 0.005
    ht = 2.065
    for xx in (a - 0.028, b + 0.028):
        box(
            "Tapajuntas · jamba",
            (xx, yy + 0.023, 1.048),
            (0.073, 0.064, 2.096),
            door_paint,
            0.008,
        )
        box(
            "Filete de jamba",
            (xx, yy + 0.054, 1.048),
            (0.053, 0.020, 2.096),
            door_paint,
            0.005,
        )
    box(
        "Tapajuntas superior",
        ((a + b) / 2, yy + 0.025, ht + 0.036),
        (b - a + 0.13, 0.066, 0.081),
        door_paint,
        0.008,
    )
    count = 2 if dual else 1
    w = (b - a) / count
    for i in range(count):
        c = a + w * (i + 0.5)
        f = yy + 0.002
        if dual:
            for x in [-1, 1]:
                box(
                    "Larguero hoja acristalada",
                    (c + x * (w / 2 - 0.045), f, ht / 2),
                    (0.084, 0.045, ht),
                    door_paint,
                )
            for z, h in [(ht - 0.052, 0.104), (0.284, 0.568)]:
                box("Travesaño hoja acristalada", (c, f, z), (w - 0.14, 0.047, h), door_paint)
            box(
                "Vidrio interior",
                (c, f - 0.014, 1.262),
                (w - 0.15, 0.006, 1.425),
                glass,
                0,
            )
            for z in [1.01, 1.50]:
                box(
                    "Junquillo horizontal",
                    (c, f + 0.004, z),
                    (w - 0.155, 0.038, 0.023),
                    door_paint,
                    0.004,
                )
            box(
                "Junquillo vertical",
                (c, f + 0.004, 1.27),
                (0.024, 0.038, 1.43),
                door_paint,
                0.004,
            )
            box(
                "Cuarterón inferior",
                (c, f + 0.031, 0.285),
                (w - 0.19, 0.016, 0.345),
                door_paint,
                0.018,
            )
        else:
            box(
                "Hoja lacada de cocina",
                (c, f, ht / 2),
                (w - 0.012, 0.048, ht - 0.012),
                door_paint,
                0.009,
            )
            for z, h in [(0.405, 0.50), (1.37, 0.96)]:
                for k in [-1, 1]:
                    box(
                        "Bocel de puerta",
                        (c + k * (w / 2 - 0.11), f + 0.028, z),
                        (0.023, 0.018, h),
                        door_paint,
                        0.007,
                    )
                    box(
                        "Bocel de puerta",
                        (c, f + 0.028, z + k * h / 2),
                        (w - 0.20, 0.018, 0.023),
                        door_paint,
                        0.007,
                    )
        atx = c + (w / 2 - 0.07) * (1 if i == 0 and dual else -1)
        turned(
            "Roseta de manilla",
            (atx, f + 0.034, 0.985),
            [(0, 0.025), (0.013, 0.025)],
            brass,
            24,
            (-pi / 2, 0, 0),
        )
        rod(
            "Cuello de manilla",
            (atx, f + 0.046, 0.985),
            (atx, f + 0.095, 0.985),
            0.012,
            0.011,
            brass,
        )
        rod(
            "Manilla",
            (atx, f + 0.095, 0.985),
            (atx + (-1 if i == 0 and dual else 1) * 0.09, f + 0.094, 0.985),
            0.012,
            0.009,
            brass,
        )


door(*halls, True)
door(*kit, False)
box("Vestíbulo suelo", (-1.18, -4.55, -0.03), (1.75, 2.5, 0.06), earthen)
box("Vestíbulo estuco", (-1.18, -5.7, 1.35), (1.75, 0.12, 2.7), plaster)
for s in (-1, 1):
    box("Vestíbulo estuco", (-1.18 + s * 0.83, -4.55, 1.35), (0.11, 2.5, 2.7), plaster)
box(
    "Vestíbulo · puerta al fondo",
    (-1.12, -5.627, 1.021),
    (0.79, 0.045, 2.04),
    door_paint,
    0.008,
)
for sx in [-1, 1]:
    box(
        "Vestíbulo · cerco al fondo",
        (-1.12 + sx * 0.417, -5.59, 1.046),
        (0.055, 0.058, 2.094),
        door_paint,
    )
box("Vestíbulo · dintel al fondo", (-1.12, -5.59, 2.07), (0.85, 0.055, 0.059), door_paint)
# Corredera de dos paños y un solo hueco.
for x in [-1.283, 1.283]:
    box("Cerco blanco de ventana", (x, Y, 1.087), (0.083, 0.166, 2.174), door_paint, 0.006)
for z in [0.036, 2.143]:
    box("Marco horizontal ventana", (0, Y, z), (2.60, 0.16, 0.072), door_paint)
for i in [-1, 1]:
    cx = i * 0.621
    yy = Y - 0.012 + i * 0.024
    for x in [cx - 0.605, cx + 0.605]:
        box(
            "Perfil vertical corredera",
            (x, yy, 1.089),
            (0.043, 0.058, 2.09),
            door_paint,
            0.006,
        )
    for z in [0.082, 2.09]:
        box(
            "Perfil horizontal corredera",
            (cx, yy, z),
            (1.235, 0.055, 0.061),
            door_paint,
            0.005,
        )
    box("Vidrio de corredera", (cx, yy, 1.089), (1.17, 0.003, 1.96), glass, 0)
    box(
        "Tirador embutido",
        (i * 1.206, yy - 0.034, 1.02),
        (0.022, 0.016, 0.13),
        brass,
        0.009,
    )
for s in (-1, 1):
    drape(s * 1.51, 0.48)
box("Galería de cortinas", (0, 3.154, 2.603), (3.60, 0.23, 0.155), trim, 0.014)


# Chimenea de obra. Las jambas, el hueco con ladrillo, el cesto y las cornisas
# tienen volumen. La pantalla mide aprox. 1,17 × 0,68 m.
vase_glass = mat("Vidrio incoloro del jarrón", "ffffff", rough=.055)
vase_shader = vase_glass.node_tree.nodes.get("Principled BSDF")
vase_shader.inputs["Transmission Weight"].default_value = 1
vase_shader.inputs["IOR"].default_value = 1.46

def branch_vase(x, y, z, scale=1, clear=False):
    r = .100 if clear else .091
    # A thin, open glass belly on the coffee table, ceramic on the dining table.
    profile = [(0,r*.60),(.009,r*.72),(.038,r*.93),(.084,r),(.126,r*.90),
               (.173,r*.54),(.204,r*.49),(.210,r*.52)]
    if clear:
        profile += [(z0, rad-.003) for z0,rad in reversed(profile[1:])] + [(.006,.002)]
    turned("Jarrón de vidrio soplado" if clear else "Jarrón de gres",
           (x, y, z), [(z0*scale,rad*scale) for z0,rad in profile],
           vase_glass if clear else earthen, 64)
    lines = []
    vs = []
    fs = []
    inds = []
    for j in range(16):
        az = 2 * pi * j / 16 + rng.uniform(-0.22, 0.22)
        hei = rng.uniform(0.30, 0.54) * scale
        span = rng.uniform(0.15, 0.31) * scale

        def pos(t, az=az, span=span, hei=hei):
            return Vector(
                (
                    x + span * cos(az) * t**1.4,
                    y + span * sin(az) * t**1.4,
                    z + 0.175 * scale + hei * t - 0.055 * scale * t * t,
                )
            )

        stem = [pos(i / 9) for i in range(10)]
        if clear:
            stem.insert(0,Vector((x - .046*scale*cos(az), y - .046*scale*sin(az), z + .009)))
        lines.append(stem)
        for k in range(1, 11):
            a = pos(0.13 + k * 0.079)
            ang = az + (1 if k % 2 else -1) * rng.uniform(0.48, 1.20)
            length = rng.uniform(0.045, 0.079) * scale
            width = rng.uniform(0.008, 0.015) * scale
            direction = Vector(
                (
                    cos(ang) * length,
                    sin(ang) * length,
                    rng.uniform(0.010, 0.037) * scale,
                )
            )
            cross = Vector((-sin(ang) * width, cos(ang) * width, 0.003 * scale))
            h = len(vs)
            vs.extend(
                [
                    a,
                    a + direction * 0.46 + cross,
                    a + direction,
                    a + direction * 0.46 - cross,
                    a + direction * 0.49 + Vector((0, 0, 0.005 * scale)),
                ]
            )
            for i in range(4):
                fs.append((h + i, h + (i + 1) % 4, h + 4))
                inds.append((k + j) % 5)
    curves("Ramas de olivo", lines, bark, 0.0020 * scale)
    o = mesh("Hojas lanceoladas", vs, fs, None, smooth=True)
    for m in leaf:
        o.data.materials.append(m)
    for f, idx in zip(o.data.polygons, inds):
        f.material_index = idx


def wicker_basket(x, y, z, w, d, h):
    levels = 16
    lines = []
    vertical = []
    turned_mat = mat("Interior oscuro del cesto", "79583b", rough=0.79)
    box(
        "Fondo del cesto",
        (x, y, z + 0.013),
        (w * 0.85, d * 0.85, 0.027),
        turned_mat,
        0.012,
    )
    for j in range(levels):
        v = j / (levels - 1)
        ww = w * (0.88 + 0.12 * v)
        dd = d * (0.88 + 0.12 * v)
        ls = rounded_loop(ww, dd, 0.044, z + 0.018 + v * (h - 0.02), 12)
        lines.append([(x + a, y + b, c) for a, b, c in ls])
    for s in (-1, 1):
        for i in range(20):
            xx = (i / 19 - 0.5) * (w - 0.082)
            vertical.append(
                [
                    (
                        x + xx * (0.88 + 0.12 * k / 12),
                        y + s * (d / 2 * (0.88 + 0.12 * k / 12) + 0.003 * cos(k * pi)),
                        z + 0.008 + k * h / 12,
                    )
                    for k in range(13)
                ]
            )
        for i in range(12):
            yy = (i / 11 - 0.5) * (d - 0.065)
            vertical.append(
                [
                    (
                        x + s * (w / 2 * (0.88 + 0.12 * k / 12) + 0.003 * cos(k * pi)),
                        y + yy * (0.88 + 0.12 * k / 12),
                        z + 0.008 + k * h / 12,
                    )
                    for k in range(13)
                ]
            )
    curves("Vueltas de mimbre", lines, weave, 0.006, True)
    curves("Urdimbre del cesto", vertical, weave, 0.0035)
    curves("Remate trenzado de cesto", [lines[-1]], canemat, 0.009, True)


def slab_book(name, loc, dim, cover):
    x, y, z = loc
    w, d, h = dim
    box(name + " · papel", (x, y, z), (w - 0.008, d - 0.006, h - 0.008), paper, 0.002)
    for k in [-1, 1]:
        box(
            name + " · cubierta",
            (x, y, z + k * (h / 2 - 0.002)),
            (w, d, 0.004),
            cover,
            0.0015,
        )
    box(name + " · lomo", (x, y - d / 2 + 0.002, z), (w, 0.004, h), cover, 0.001)


bricks = [
    mat("Arcilla del hogar " + str(i), v, rough=0.84)
    for i, v in enumerate(["875d41", "997251", "906748", "a27752", "805a40"])
]
mortar = mat("Mortero refractario", "705744", rough=0.88)
# Centímetros compartidos con el recorrido 3D y las cotas del plano amueblado.
data = (HERE.parent.parent / "house/rooms/fireplace.js").read_text(encoding="utf-8")
fireplace, _ = json.JSONDecoder().raw_decode(data.split("window.salonFireplace = ", 1)[1])
bay = fireplace["tvBay"]
mantel, hearth = fireplace["mantel"], fireplace["hearth"]
tv, bookcase = fireplace["screen"], fireplace["bookcase"]
study = fireplace["cinema"]


@contextmanager
def regular_layout():
    # Preserve the random sequence and existing geometry in every other view.
    before = set(sc.objects) if cinema else None
    yield
    if cinema:
        for obj in set(sc.objects) - before:
            obj.hide_render = True
# La altura del hueco es una dimensión, no una cota sobre el pavimento.
# El levantamiento y la pared estimada en planta coinciden al centímetro.
span_cm = Y * 100 - fireplace["centreY"] - mantel["width"] / 2
if abs(span_cm - bay["width"]) > 1 or bay["height"] > H * 100:
    raise ValueError("Revisar las medidas del hueco junto a la chimenea")
sc["Hueco TV actual · ancho (cm)"] = bay["width"]
sc["Hueco TV actual · alto (cm)"] = bay["height"]
with frame(-X, fireplace["centreY"]/100, 0, pi / 2):
    box("Solera de piedra", (0, -0.20, hearth["top"]/200),
        (hearth["width"]/100, hearth["depth"]/100, hearth["top"]/100), stone, 0.009)
    box("Fondo del hogar", (0, -0.014, 0.51), (1.11, 0.031, 0.89), mortar, 0.005)
    for s in (-1, 1):
        box(
            "Mocheta interior",
            (s * 0.536, -0.170, 0.51),
            (0.04, 0.31, 0.89),
            mortar,
            0.003,
        )
    for j in range(12):
        h = 0.067
        z = 0.10 + j * 0.069 + h / 2
        pitch = 0.21
        for i in range(-4, 4):
            a = max(-0.529, i * pitch + (j % 2) * pitch * 0.5)
            b = min(0.529, (i + 1) * pitch + (j % 2) * pitch * 0.5 - 0.004)
            if b - a > 0.004:
                box(
                    "Ladrillo visto",
                    ((a + b) / 2, -0.038, z),
                    (b - a, 0.036, h),
                    rng.choice(bricks),
                    0.0025,
                )
        for s in (-1, 1):
            for i in range(3):
                a = min(0.018 + i * 0.15 + (j % 2) * 0.072, 0.318)
                b = min(0.018 + (i + 1) * 0.15 + (j % 2) * 0.072 - 0.004, 0.318)
                if b - a > 0.005:
                    box(
                        "Retorno de ladrillo",
                        (s * 0.515, -(a + b) / 2, z),
                        (0.023, b - a, h),
                        rng.choice(bricks),
                        0.002,
                    )
    for s in (-1, 1):
        for xx, y, z, w, d, h in [
            (0.674, -0.185, 0.545, 0.263, 0.35, 0.947),
            (0.658, -0.329, 0.55, 0.213, 0.085, 0.93),
            (0.559, -0.318, 0.524, 0.043, 0.075, 0.882),
            (0.749, -0.364, 0.58, 0.048, 0.045, 0.93),
            (0.672, -0.201, 0.13, 0.29, 0.385, 0.094),
        ]:
            box("Jamba moldurada", (s * xx, y, z), (w, d, h), stone, 0.008)
    for z, width, depth, ht in [
        (0.931, 1.27, 0.345, 0.061),
        (0.999, 1.55, 0.37, 0.11),
        (1.069, 1.58, 0.385, 0.043),
        (1.106, 1.64, 0.415, 0.041),
        (mantel["top"]/100 - .019, mantel["width"]/100, mantel["depth"]/100, 0.038),
    ]:
        box("Repisa de caliza", (0, -depth / 2, z), (width, depth, ht), stone, 0.009)
    for i in range(23):
        box(
            "Dintel de ladrillo",
            ((i - 11) * 0.047, -0.286, 0.857),
            (0.045, 0.054, 0.107),
            bricks[i % 5],
            0.0018,
        )
    wicker_basket(-0.038, -0.18, 0.090, 0.61, 0.255, 0.32)
    for i in range(3):
        rod(
            "Leña de olivo",
            (-0.25 + i * 0.12, -0.18, 0.35 + i * 0.012),
            (0.04 + i * 0.07, -0.14, 0.36 + i * 0.018),
            0.028,
            0.019,
            bark,
        )
with regular_layout(), frame(-X, fireplace["centreY"]/100, 0, pi / 2):
    box("TV · marco delgado", (0, -0.082, tv["centreZ"]/100),
        (tv["width"]/100, 0.057, tv["height"]/100), black, 0.013)
    box(
        "TV · pantalla apagada",
        (0, -0.114, tv["centreZ"]/100 + .001),
        (tv["width"]/100 - .02, 0.007, tv["height"]/100 - .026),
        screen,
        0.006,
    )
# Librería baja, entre chimenea y jardín.
with regular_layout(), frame(-X, bookcase["centreY"]/100, 0, pi / 2):
    length = bookcase["width"]/100
    depth = bookcase["depth"]/100
    for xx in [-0.415, 0.415]:
        box(
            "Librería · costado",
            (xx, -depth / 2, 0.407),
            (0.047, depth, 0.73),
            oak["z"],
            0.008,
        )
    # The frontal study shows two left-hand niches and a flush, narrow door at right.
    box("Librería · división de los nichos", (0.238, -depth/2, .404),
        (.024, depth-.018, .612), oak["z"], .0025)
    box("Librería · puerta lisa", (.326, -.343, .403),
        (.151, .018, .607), oak["z"], .0025)
    for z in [0.09, 0.379, 0.718]:
        box(
            "Librería · balda",
            (0, -depth / 2, z),
            (length - 0.07, depth, 0.037),
            oak["x"],
            0.007,
        )
    box("Librería · zócalo", (0, -0.16, 0.045), (0.80, 0.27, 0.078), oak["x"], 0.006)
    box("Librería · fondo", (0, -0.025, 0.40), (0.83, 0.03, 0.64), oak["x"], 0.003)
    for i in range(9):
        x = -0.335 + i * 0.043
        h = rng.uniform(0.177, 0.272)
        box(
            "Libro de pie",
            (x, -0.179, 0.397 + h / 2),
            (0.031, 0.158, h),
            bookm[i % 7],
            0.002,
            rot=(0, rng.uniform(-0.06, 0.08), 0),
        )
        box(
            "Nervio de lomo",
            (x, -0.260, 0.415 + h * 0.74),
            (0.024, 0.003, 0.003),
            paper,
            0.001,
        )
    for j in range(3):
        slab_book(
            "Monografía",
            (-0.12, -0.23, 0.125 + j * 0.035),
            (0.34, 0.18, 0.033),
            bookm[j],
        )
    turned(
        "Base de lámpara",
        (0.22, -0.179, 0.738),
        [
            (0, 0.069),
            (0.011, 0.096),
            (0.05, 0.101),
            (0.12, 0.115),
            (0.177, 0.108),
            (0.211, 0.090),
            (0.241, 0.055),
            (0.263, 0.036),
        ],
        earthen,
    )
    rod(
        "Tija de lámpara",
        (0.22, -0.179, 0.985),
        (0.22, -0.179, 1.095),
        0.012,
        0.011,
        brass,
    )
    # Cono truncado abierto, aro y difusor de tela.
    ring = []
    fac = []
    N = 72
    for z, r in [(1.039, 0.180), (1.048, 0.181), (1.26, 0.152), (1.264, 0.152)]:
        for i in range(N):
            ring.append(
                (0.22 + r * cos(2 * pi * i / N), -0.179 + r * sin(2 * pi * i / N), z)
            )
    for j in range(3):
        for i in range(N):
            fac.append(
                (
                    j * N + i,
                    j * N + (i + 1) % N,
                    (j + 1) * N + (i + 1) % N,
                    (j + 1) * N + i,
                )
            )
    mesh("Pantalla de lino crema", ring, fac, shade, smooth=True)
    for z, r in [(1.043, 0.18), (1.261, 0.152)]:
        curves(
            "Ribete de pantalla",
            [
                [
                    (
                        0.22 + r * cos(2 * pi * i / N),
                        -0.179 + r * sin(2 * pi * i / N),
                        z,
                    )
                    for i in range(N)
                ]
            ],
            shade,
            0.003,
            True,
        )
# Sofá único. Bastidor de 3,04 × 0,98 m y tres módulos de asiento. Está contra
# la pared derecha y mira a la chimenea. Las almohadas son piezas cosidas.
with frame(X - 0.50, 0.71, 0, -pi / 2):
    # +Y local es el respaldo, +X local apunta al comedor.
    for x in (-1.35, 1.35):
        for y in (-0.341, 0.34):
            rod("Sofá · pie corto de roble", (x, y, .002), (x, y, .132),
                .024, .034, oak["z"])
    box("Sofá · frente corrido tapizado", (0, .003, .191), (3.00, .90, .172),
        upholstery, .021)
    box("Sofá · bastidor posterior", (0, .376, .475), (2.96, .18, .69),
        upholstery, .038)
    for side in (-1, 1):
        # The reference arm is a narrow, flat, upholstered side extending to the plinth.
        box("Sofá · costado tapizado", (side * 1.455, -.004, .370),
            (.13, .966, .525), upholstery, .024)
    for i, x in enumerate((-.919, 0, .919)):
        cloth_form("Sofá · asiento con costura perimetral", (x, -.077, .353),
                   (.926, .788, .171), upholstery, shape=(.32, .20),
                   seam=(piping, [-.32]), seed=2+i)
        cloth_form("Sofá · respaldo independiente", (x, .235, .650),
                   (.925, .218, .483), upholstery, rot=(math.radians(-10), 0, 0),
                   shape=(.40, .26), seed=4-i)
    # From the garden end towards the dining table, the loose cushions alternate.
    for x, fabric, lean, twist, size in [
        (-1.12, olive, -12, -6, .466), (-.60, upholstery, -14, 5, .47),
        (.47, olive, -16, -5, .47), (1.10, upholstery, -12, 6, .46),
    ]:
        sewn_pillow("Sofá · almohadón", (x, .105, .629), size, .453, .165, fabric,
                    (math.radians(lean), math.radians(twist), 0))
# Una mesa de centro rectangular, dos costados macizos y tablero de roble.
with frame(0.47, 0.59):
    box(
        "Mesa de centro · tablero", (0, 0, 0.371), (0.64, 1.56, 0.062), oak["y"], 0.005
    )
    for y in [-0.742, 0.742]:
        box(
            "Mesa de centro · apoyo",
            (0, y, 0.178),
            (0.636, 0.073, 0.351),
            oak["z"],
            0.004,
        )
    box(
        "Mesa de centro · faldón", (0, 0, 0.315), (0.072, 1.14, 0.071), oak["y"], 0.006
    )
    turned(
        "Cuenco de madera",
        (0, -0.45, 0.403),
        [
            (0, 0.052),
            (0.005, 0.067),
            (0.012, 0.077),
            (0.034, 0.107),
            (0.046, 0.118),
            (0.052, 0.117),
            (0.049, 0.112),
            (0.036, 0.104),
            (0.016, 0.070),
            (0.015, 0.006),
        ],
        oak["x"],
        52,
    )
    with regular_layout():
        branch_vase(0.015, 0.32, 0.403, 0.83, clear=True)
# Butaca de roble y lona, inclinada hacia el centro del salón.
with regular_layout(), frame(-2.01, 2.50, 0, math.radians(26)):
    for s in (-1, 1):
        rod(
            "Butaca · pata delantera",
            (s * 0.298, -0.295, 0.014),
            (s * 0.261, -0.221, 0.567),
            0.018,
            0.031,
            oak["z"],
        )
        rod(
            "Butaca · montante trasero",
            (s * 0.287, 0.327, 0.014),
            (s * 0.264, 0.266, 0.54),
            0.019,
            0.032,
            oak["z"],
        )
        rod(
            "Butaca · respaldo de madera",
            (s * 0.264, 0.21, 0.33),
            (s * 0.259, 0.334, 0.831),
            0.030,
            0.023,
            oak["z"],
        )
        curves("Butaca · apoyabrazos curvado de roble", [[
            (s*.286,-.288,.551), (s*.285,-.253,.555), (s*.283,-.172,.557),
            (s*.282,-.045,.56), (s*.278,.087,.575), (s*.271,.177,.606),
            (s*.268,.232,.665), (s*.263,.267,.742), (s*.258,.29,.80),
        ]], oak["y"], .022)
        box(
            "Butaca · travesaño lateral",
            (s * 0.274, 0, 0.333),
            (0.037, 0.53, 0.065),
            oak["y"],
            0.011,
        )
    for y, z in [(-0.218, 0.321), (0.227, 0.344)]:
        box("Butaca · traviesa", (0, y, z), (0.54, 0.048, 0.069), oak["x"], 0.009)
    cloth_form(
        "Butaca · asiento",
        (0, -0.014, 0.392),
        (0.56, 0.54, 0.137),
        upholstery,
        shape=(0.44, 0.32),
        seam=(piping, [0.4]),
    )
    sewn_pillow("Butaca · almohadón de respaldo", (0, .215, .639),
                .54, .441, .118, upholstery, (math.radians(-14), 0, 0))


if cinema:
    cabinet = study["cabinet"]
    if args.cabinet_height not in cabinet["heights"]:
        parser.error("Altura de mueble no prevista")
    w, d, h = cabinet["width"]/100, cabinet["depth"]/100, args.cabinet_height/100
    centre = (fireplace["centreY"] + (mantel["width"] + bay["width"])/2)/100
    # The plinth clears the skirting. The slatted centre panel is flanked
    # by two flat doors, with no handles or equipment above the top.
    with frame(-X + .032, centre, 0, pi/2):
        box("Zócalo retranqueado", (0,-d/2,.033), (w-.19,d-.12,.066), wood["x"],.004)
        box("Interior en sombra", (0,-(d-.025)/2,(h+.064)/2), (w-.018,d-.025,h-.075), black,.003)
        for z in [.076,h-.012]:
            box("Tablero de roble", (0,-d/2,z), (w,d,.024), oak["x"],.005)
        for s in [-1,1]:
            box("Costado", (s*(w/2-.011),-d/2,(h+.064)/2), (.022,d,h-.112), oak["z"],.003)
            box("Puerta enrasada", (s*(w/3-.011),-d+.011,(h+.058)/2),
                (w/3-.032,.022,h-.132), oak["x"],.003)
        for i in range(24):
            box("Listón", ((i-11.5)*w/72,-d+.011,(h+.058)/2),
                (.017,.022,h-.132), oak["z"],.002)

# Pufs pera, con seis paños, base achatada e inclinación posterior.
def beanbag(x, y, turn, seed):
    with frame(x, y, 0, turn):
        prof = [
            (0.010, 0.18),
            (0.019, 0.31),
            (0.051, 0.388),
            (0.110, 0.426),
            (0.175, 0.435),
            (0.257, 0.417),
            (0.349, 0.38),
            (0.425, 0.331),
            (0.502, 0.278),
            (0.584, 0.228),
            (0.657, 0.174),
            (0.719, 0.126),
            (0.755, 0.080),
            (0.771, 0.038),
            (0.775, 0.009),
        ]

        def pt(j, t, expand=1):
            z, r = prof[j]
            v = z / 0.775
            rr = (
                r
                * expand
                * (
                    1
                    + 0.022 * sin(3 * t + seed) * sin(pi * v)
                    + 0.012 * cos(7 * t + seed) * sin(pi * v)
                    - 0.027 * cos(6 * t) * sin(pi * v) ** 1.5
                    + 0.014 * sin(13*t + seed + 3*v) * math.exp(-((v-.15)/.12)**2)
                )
            )
            return (
                rr * cos(t) + 0.028 * v * v * sin(seed),
                rr * 0.94 * sin(t) - 0.132 * v**1.8,
                z - 0.043 * max(0, sin(t)) ** 3 * sin(pi * v) ** 1.7
                - .032 * max(0, (v-.90)/.10)**2,
            )

        n = 72
        verts = [pt(j, 2 * pi * i / n) for j in range(len(prof)) for i in range(n)]
        faces = [
            (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
            for j in range(len(prof) - 1)
            for i in range(n)
        ]
        faces.append(tuple(range(len(verts) - n, len(verts))))
        faces.append(tuple(reversed(range(n))))
        mesh("Puf pera de seis paños", verts, faces, olive, smooth=True)
        for k in range(6):
            curves(
                "Costura radial de puf",
                [[pt(j, k * pi / 3, 1.0008) for j in range(len(prof))]],
                sage_dark,
                0.00085,
            )
        curves(
            "Costura de base de puf",
            [[pt(2, i * 2 * pi / n, 1.001) for i in range(n)]],
            sage_dark,
            0.0011,
            True,
        )


if not args.sin_pufs:
    beanbag(-0.59, -1.06, -0.07, 2)
    beanbag(0.48, -1.08, 0.085, 6)


# Mesa y sillas del comedor. La rejilla es geometría perforada con curvatura.
def dining_chair(x, y, rot):
    with frame(x, y, 0, rot):
        for s in (-1, 1):
            rod(
                "Silla · pata delantera",
                (s * 0.213, -0.221, 0.014),
                (s * 0.179, -0.167, 0.446),
                0.015,
                0.024,
                oak["z"],
            )
            rod(
                "Silla · pata trasera",
                (s * 0.212, 0.243, 0.014),
                (s * 0.181, 0.171, 0.466),
                0.015,
                0.026,
                oak["z"],
            )
            rod(
                "Silla · montante",
                (s * 0.181, 0.17, 0.415),
                (s * 0.213, 0.245, 0.857),
                0.024,
                0.021,
                oak["z"],
            )
            box(
                "Silla · larguero",
                (s * 0.18, 0.002, 0.404),
                (0.036, 0.349, 0.054),
                oak["y"],
                0.007,
            )
        for yy in (-0.163, 0.165):
            box(
                "Silla · traviesa",
                (0, yy, 0.407),
                (0.362, 0.039, 0.060),
                oak["x"],
                0.007,
            )
        cloth_form(
            "Silla · asiento tapizado",
            (0, -0.017, 0.459),
            (0.434, 0.412, 0.092),
            upholstery,
            shape=(0.45, 0.29),
            seam=(piping, [0.05]),
        )

        def yy(x, z):
            return 0.193 + (z - 0.515) * 0.18 + 0.029 * (1 - (x / 0.215) ** 2)

        def B(x, z):
            return (x, yy(x, z), z)

        for z, rad in [(0.554, 0.021), (0.839, 0.022)]:
            curves(
                "Silla · travesaño arqueado",
                [
                    [
                        B(-0.212 + i * 0.424 / 18, z + 0.008 * (1 - ((i - 9) / 9) ** 2))
                        for i in range(19)
                    ]
                ],
                oak["x"],
                rad,
            )
        lines = []
        A = 0.189
        bottom = 0.568
        top = 0.824
        for i in range(26):
            xx = -A + i * (2 * A / 25)
            lines.append([B(xx, bottom + (top - bottom) * j / 6) for j in range(7)])
        for j in range(18):
            zz = bottom + j * (top - bottom) / 17
            lines.append([B(-A + 2 * A * i / 16, zz) for i in range(17)])
        for k in (-1, 1):
            for h in range(-16, 25):
                pts = []
                for l in range(55):
                    z = bottom + l * (top - bottom) / 54
                    xx = h * 0.025 + k * (z - bottom) * 0.95
                    if -A <= xx <= A:
                        pts.append(B(xx, z))
                if len(pts) > 1:
                    lines.append(pts)
        curves("Silla · rejilla de ratán tejido", lines, canemat, 0.0022)


dining_x, dining_y = 0.40, -2.49
with frame(dining_x, dining_y):
    for x in (-0.72, 0.72):
        for y in (-0.29, 0.29):
            box("Mesa comedor · pata cuadrada", (x, y, .369),
                (.075, .075, .72), oak["z"], .004)
    for s in (-1, 1):
        box(
            "Mesa comedor · faldón longitudinal",
            (0, s * 0.304, 0.681),
            (1.49, 0.045, 0.092),
            oak["x"],
            0.009,
        )
        box(
            "Mesa comedor · faldón transversal",
            (s * 0.733, 0, 0.681),
            (0.048, 0.623, 0.092),
            oak["y"],
            0.009,
        )
    box(
        "Mesa del comedor · roble", (0, 0, 0.754), (1.78, 0.85, 0.063), oak["x"], 0.007
    )
    branch_vase(0, .027, .786, .87)
# Las dos sillas traseras se muestran recogidas. Su travesaño arqueado queda
# a 3,1 cm del yeso: hace falta revisar el espacio para retirarlas y sentarse.
for offset in [-0.48, 0.52]:
    dining_chair(dining_x + offset, dining_y - 0.49, pi)
    dining_chair(dining_x + offset, dining_y + 0.58, 0)
# Porche cubierto, pavimento claro, jardín, medianera blanca y celosía.
patio = mat("Porche · losa existente", "c5c0b4", "e7e2d7", rough=0.72)
extwhite = mat("Exterior encalado", "e9e9de", "f5f4ed", rough=0.76)
grass = mat("Césped del jardín", "486332", "82984b", rough=0.88)
extcloth = mat("Malla de silla de exterior", "e2e0d1", "f2f0e2", "cloth", 0.77)
exteriorfloor = mat("Junta de losa existente", "b2ada3", rough=0.85)
box("Porche · base", (0.0, 4.91, -0.085), (6.0, 3.54, 0.12), exteriorfloor)
for j in range(5):
    for i in range(8):
        box(
            "Porche · losa de piedra",
            ((i - 3.5) * 0.75, 3.70 + j * 0.71, -0.022),
            (0.748, 0.708, 0.037),
            patio,
            0.002,
        )
box("Porche · cubierta", (0, 4.84, 2.77), (6.02, 3.16, 0.19), extwhite, 0.015)
for sx in [-1, 1]:
    box("Porche · pared lateral", (sx * 2.99, 4.85, 1.33), (0.18, 3.23, 2.66), extwhite)
box("Porche · perfil frontal", (0, 6.385, 2.629), (6.01, 0.085, 0.12), trim, 0.01)
for xx in [-1.6, 1.6]:
    box("Aplique de exterior", (xx, 3.52, 1.83), (0.095, 0.064, 0.125), extwhite, 0.014)
box("Jardín · césped", (0, 8.51, -0.079), (6.10, 4.27, 0.12), grass)
for xx in [-3.02, 3.02]:
    box("Jardín · tapia lateral", (xx, 8.33, 0.68), (0.18, 4.14, 1.38), extwhite)
box("Jardín · tapia encalada", (0, 10.38, 0.67), (6.17, 0.155, 1.36), extwhite, 0.012)
box("Jardín · albardilla", (0, 10.38, 1.366), (6.18, 0.19, 0.055), extwhite, 0.014)
# Trama romboidal de la valla vista en cesped.jpg.
lines = []
lo, hi = -3.03, 3.03
zb, zt = 1.38, 1.95
for s in [-1, 1]:
    for k in range(-48, 49):
        at = k * 0.094
        start = max(zb, zb + (lo - at if s > 0 else at - hi))
        end = min(zt, zb + (hi - at if s > 0 else at - lo))
        if end > start:
            lines.append([(at + s * (zz - zb), 10.364, zz) for zz in (start, end)])
curves("Celosía real del jardín", lines, extwhite, 0.012)
for xx in [-3, -1.51, 0, 1.51, 3]:
    box("Poste de celosía", (xx, 10.37, 1.67), (0.052, 0.052, 0.60), extwhite)
box("Pasamanos de celosía", (0, 10.37, 1.973), (6.09, 0.057, 0.044), extwhite)
# Árboles lejanos: banda de fotografía de esta misma propiedad detrás del
# cerramiento 3D. La foto no sustituye superficies interiores ni el porche.
land = bpy.data.materials.new("Arbolado real detrás de la medianera")
land.use_nodes = True
nd = land.node_tree.nodes
lk = land.node_tree.links.new
em = nd.new("ShaderNodeEmission")
t = nd.new("ShaderNodeTexImage")
t.image = bpy.data.images.load(str(ROOT / "site/video-stills/garden-porch/cesped.jpg"))
lk(t.outputs["Color"], em.inputs["Color"])
em.inputs["Strength"].default_value = 2.2
lk(em.outputs[0], nd.get("Material Output").inputs[0])
vt = [(-7, 12.95, 1.42), (7, 12.95, 1.42), (7, 12.95, 4.68), (-7, 12.95, 4.68)]
plate = mesh("Foto del arbolado real", vt, [(0, 1, 2, 3)], land)
uv = plate.data.uv_layers.new()
# Subrectángulo por debajo del toldo que asoma en la fotografía.
for l, (u, v) in zip(
    uv.data, [(0.015, 0.716), (0.98, 0.716), (0.98, 0.931), (0.015, 0.836)]
):
    l.uv = (u, v)
if args.view == "mesa-pano":
    # A camera inside the porch sees the sides and top of this cropped plate.
    # Feather those borders into the daylight sky using a separate UV set.
    visible_uv = nd.new("ShaderNodeUVMap")
    visible_uv.uv_map = uv.name
    lk(visible_uv.outputs["UV"], t.inputs["Vector"])
    edge_uv = plate.data.uv_layers.new(name="Límites de foto")
    for corner, point in zip(edge_uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        corner.uv = point
    bounds = nd.new("ShaderNodeUVMap")
    bounds.uv_map = edge_uv.name
    xy = nd.new("ShaderNodeSeparateXYZ")
    lk(bounds.outputs["UV"], xy.inputs[0])
    def edge_fade(axis, width):
        curve = nd.new("ShaderNodeValToRGB")
        cr = curve.color_ramp
        cr.elements[0].color = (0, 0, 0, 1)
        cr.elements[1].color = (0, 0, 0, 1)
        for pos in (width, 1 - width):
            cr.elements.new(pos).color = (1, 1, 1, 1)
        cr.interpolation = "EASE"
        lk(xy.outputs[axis], curve.inputs[0])
        return curve.outputs[0]
    opacity = nd.new("ShaderNodeMath")
    opacity.operation = "MULTIPLY"
    lk(edge_fade("X", .17), opacity.inputs[0])
    lk(edge_fade("Y", .28), opacity.inputs[1])
    mix = nd.new("ShaderNodeMixShader")
    lk(opacity.outputs[0], mix.inputs[0])
    lk(nd.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
    lk(em.outputs[0], mix.inputs[2])
    lk(mix.outputs[0], nd.get("Material Output").inputs["Surface"])
plate.visible_diffuse = False
plate.visible_glossy = False
plate.visible_shadow = False
# Comedor exterior desplazado a un lado para dejar vista al césped.
# El estudio lateral reutiliza la envolvente del salón y sólo recoloca el comedor.
if porch_study:
    # El fondo fotográfico del salón está recortado para otra cámara.
    plate.hide_render = args.view != "mesa-pano"
    mat_rail = mat("Guía del cierre", "57574f", rough=0.45, metal=0.65)
    for offset in (-0.016, 0.016):
        box(
            "Guía de cierre del porche",
            (0, 6.385 + offset, 0.004),
            (5.80, 0.012, 0.008),
            mat_rail,
            0.001,
        )
    # Dos sillas entre el tablero y la pared izquierda (cara interior x=-2,90).
    length, width = 1.70, 0.85
    setback = 0.90
    table_pose = (-2.90 + setback + width / 2, 4.94, pi / 2)
    if args.porch_layout in ("actual", "madera"):
        table_pose = (0, 4.94, 0)
    seats = [
        (x, side * 0.65, 0 if side > 0 else pi)
        for x in (-0.43, 0.43)
        for side in (-1, 1)
    ]
    if args.porch_layout != "madera":
        seats += [(-1.07, 0, pi / 2), (1.07, 0, -pi / 2)]

else:
    table_pose = (1.37, 5.25, 0)
    length, width = 1.32, 0.68
    seats = [
        (x, side * 0.54, 0 if side > 0 else pi)
        for x in (-0.42, 0.42)
        for side in (-1, 1)
    ]

wood_table = porch_study and args.porch_layout == "madera"
if not porch_study or args.porch_layout != "vacio":
    with frame(table_pose[0], table_pose[1], rot=table_pose[2]):
        if wood_table:
            for i in range(10):
                box(
                    "Listón del tablero exterior",
                    (0, (i - 4.5) * width / 10, 0.735),
                    (length, width / 10 - 0.004, 0.04),
                    woodlight["x"],
                    0.005,
                )
            for sx in (-1, 1):
                for sy in (-1, 1):
                    box(
                        "Pata de madera exterior",
                        (sx * (length / 2 - 0.045), sy * (width / 2 - 0.045), 0.36),
                        (0.065, 0.065, 0.72),
                        woodlight["z"],
                    )
        elif porch_study:
            for side in (-1, 1):
                box(
                    "Bastidor lateral",
                    (0, side * (width / 2 - 0.018), 0.725),
                    (length, 0.036, 0.05),
                    trim,
                )
                box(
                    "Bastidor de cabecera",
                    (side * (length / 2 - 0.018), 0, 0.725),
                    (0.036, width - 0.072, 0.05),
                    trim,
                )
            box(
                "Tablero de vidrio",
                (0, 0, 0.747),
                (length - 0.045, width - 0.045, 0.006),
                glass,
            )
        else:
            box(
                "Porche · mesa clara",
                (0, 0, 0.732),
                (length, width, 0.045),
                extwhite,
                0.015,
            )
        if not wood_table:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    rod(
                        "Porche · patas de mesa",
                        (sx * (length / 2 - 0.07), sy * (width / 2 - 0.059), 0.008),
                        (sx * (length / 2 - 0.10), sy * (width / 2 - 0.09), 0.715),
                        0.023,
                        0.024,
                        trim,
                    )
        for x, y, angle in seats:
            with frame(x, y, rot=angle):
                if wood_table:
                    for sx in (-1, 1):
                        for sy in (-1, 1):
                            z = 0.89 if sy > 0 else 0.60
                            box(
                                "Pata de silla de madera",
                                (sx * 0.215, sy * 0.20, z / 2),
                                (0.035, 0.04, z),
                                woodlight["z"],
                            )
                        box(
                            "Brazo de madera",
                            (sx * 0.215, 0, 0.62),
                            (0.044, 0.45, 0.044),
                            woodlight["y"],
                        )
                    box(
                        "Asiento tapizado",
                        (0, 0, 0.446),
                        (0.42, 0.40, 0.096),
                        linen,
                        0.025,
                    )
                    box(
                        "Respaldo tapizado",
                        (0, 0.19, 0.68),
                        (0.42, 0.075, 0.42),
                        linen,
                        0.025,
                        (-0.09, 0, 0),
                    )
                    continue
                for sx in [-1, 1]:
                    rod(
                        "Porche · silla plegable",
                        (sx * 0.197, -0.232, 0.008),
                        (sx * 0.196, 0.178, 0.483),
                        0.014,
                        0.016,
                        trim,
                    )
                    rod(
                        "Porche · silla plegable",
                        (sx * 0.197, 0.233, 0.008),
                        (sx * 0.196, -0.170, 0.47),
                        0.014,
                        0.016,
                        trim,
                    )
                    rod(
                        "Porche · respaldo",
                        (sx * 0.196, 0.14, 0.405),
                        (sx * 0.196, 0.249, 0.848),
                        0.013,
                        0.014,
                        trim,
                    )
                box(
                    "Porche · asiento de lona",
                    (0, -0.01, 0.442),
                    (0.379, 0.336, 0.032),
                    extcloth,
                    0.012,
                )
                box(
                    "Porche · respaldo de lona",
                    (0, 0.197, 0.64),
                    (0.376, 0.028, 0.415),
                    extcloth,
                    0.012,
                    (-0.237, 0, 0),
                )


# Macetas mediterráneas rasantes en el encuentro entre terraza y jardín.
def plant(x, y, size):
    with frame(x, y):
        turned(
            "Maceta de terracota",
            (0, 0, 0),
            [
                (0, 0.13 * size),
                (0.021 * size, 0.15 * size),
                (0.29 * size, 0.201 * size),
                (0.33 * size, 0.215 * size),
                (0.362 * size, 0.216 * size),
                (0.366 * size, 0.194 * size),
            ],
            earthen,
        )
        vs = []
        fs = []
        mi = []
        for j in range(125):
            t = rng.random() * 2 * pi
            r = rng.uniform(0.025, 0.205) * size
            height = rng.uniform(0.20, 0.57) * size
            splay = rng.uniform(0.018, 0.19) * size
            X, Y = r * cos(t), r * sin(t)
            w = rng.uniform(0.004, 0.012) * size
            start = len(vs)
            for k in range(5):
                v = k / 4
                rr = splay * v * v
                z = 0.349 * size + height * (v - 0.22 * v * v)
                wd = w * (sin(pi * v) * 0.75 + 0.15)
                for side in [-1, 1]:
                    vs.append(
                        (
                            X + rr * cos(t) + side * wd * sin(t),
                            Y + rr * sin(t) - side * wd * cos(t),
                            z,
                        )
                    )
            for k in range(4):
                fs.append(
                    tuple(start + q for q in [2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2])
                )
                mi.append(j % 5)
        o = mesh("Follaje gris de maceta", vs, fs, None, smooth=True)
        for m in leaf:
            o.data.materials.append(m)
        for f, i in zip(o.data.polygons, mi):
            f.material_index = i


if porch_study:
    if args.porch_layout != "vacio":
        with frame(*table_pose[:2], z=0.75, rot=table_pose[2]):
            if wood_table:
                plant(0.10, 0.06, 0.65)
            else:
                plant(-0.34, 0, 0.30)
                plant(0.34, 0, 0.30)
    # Ventilador bajo la cubierta, visible desde el jardín en IMG_2962.
    with frame(-0.18, 4.74, z=2.49):
        rod("Vástago del ventilador", (0, 0, 0.02), (0, 0, 0.19), 0.026, 0.026, trim)
        turned(
            "Motor del ventilador",
            (0, 0, -0.01),
            [(0, 0.09), (0.06, 0.12), (0.11, 0.08)],
            trim,
        )
        for i in range(3):
            with frame(rot=2 * pi * i / 3):
                box(
                    "Aspa del ventilador",
                    (0.32, 0, 0.065),
                    (0.53, 0.095, 0.018),
                    trim,
                    0.008,
                )
else:
    plant(-1.18, 6.27, 1.19)
    plant(-0.76, 6.34, 0.73)


# Iluminación diurna y puntos empotrados. Las áreas rectangulares simulan la
# luz difusa que entra del patio y el rebote que recibe la estancia.
def area(name, loc, target, power, size, size_y=None, kelvin_color=(1, 0.92, 0.82)):
    la = bpy.data.lights.new(name, "AREA")
    la.energy = power
    la.color = kelvin_color
    la.shape = "RECTANGLE"
    la.size = size
    la.size_y = size_y if size_y else size
    o = bpy.data.objects.new(name, la)
    sc.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (
        (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    )
    return o


def pointlight(name, loc, watts, rad, clr):
    la = bpy.data.lights.new(name, "POINT")
    la.energy = watts
    la.color = clr
    la.shadow_soft_size = rad
    o = bpy.data.objects.new(name, la)
    sc.collection.objects.link(o)
    o.location = loc
    return o


light_ring = mat("Aro de foco empotrado", "ddd8ce", rough=0.38)
luminous = mat("Difusor de foco", "fff2db", rough=0.35, emission=2.7)
turned(
    "Detector del techo",
    (0.02, 0.11, H - 0.038),
    [(0, 0.046), (0.004, 0.056), (0.022, 0.059), (0.033, 0.064)],
    trim,
    48,
)
for xx in [-1.68, 1.68]:
    for yy in [-2.32, -0.57, 1.24, 2.55]:
        turned(
            "Aro de downlight",
            (xx, yy, H - 0.012),
            [(0, 0.049), (0.004, 0.056), (0.009, 0.058)],
            light_ring,
            32,
        )
        turned(
            "Óptica de downlight",
            (xx, yy, H - 0.015),
            [(0, 0.034), (0.003, 0.040)],
            luminous,
            32,
        )
        area(
            "Luz de foco",
            (xx, yy, H - 0.024),
            (xx, yy, 0),
            4.3,
            0.069,
            0.069,
            (1, 0.83, 0.63),
        )
area(
    "Entrada difusa del jardín",
    (0, 3.23, 1.51),
    (-0.22, -0.9, 1.03),
    105,
    2.44,
    1.80,
    (1, 0.96, 0.90),
)
area(
    "Rebote del techo",
    (0, -0.5, 2.58),
    (0.35, -0.3, 0),
    29,
    3.65,
    4.50,
    (1, 0.91, 0.80),
)
area(
    "Luz de cielo sobre la tapia",
    (-0.4, 6.8, 4.2),
    (0, 10.35, 0.90),
    451,
    5.60,
    3.3,
    (0.91, 0.96, 1),
)
area(
    "Rebote del porche",
    (-2.2, 6.2, 2.35),
    (0.7, 4.71, 0.76),
    80,
    2.4,
    1.9,
    (1, 0.96, 0.90),
)
area("Luz del vestíbulo", (-1.18, -4.65, 2.42), (-1.18, -4.45, 0), 32, 1.23, 1.8)
if not cinema:
    pointlight(
        "Lámpara de sobremesa", (-X + 0.178, 1.90, 1.13), 1.2, 0.050, (1, 0.75, 0.49)
    )
sun = bpy.data.lights.new("Sol suave del jardín", "SUN")
sun.energy = 2.40
sun.angle = 0.080
sun.color = (1, 0.915, 0.78)
ob = bpy.data.objects.new("Sol suave del jardín", sun)
sc.collection.objects.link(ob)
ob.rotation_euler = Vector((0.23, -1, -0.41)).to_track_quat("-Z", "Y").to_euler()
world = bpy.data.worlds.new("Cielo de luz difusa")
world.use_nodes = True
back = world.node_tree.nodes.get("Background")
back.inputs["Color"].default_value = color("e2ebff")
back.inputs["Strength"].default_value = 0.65
if args.neutral_light:
    # Soft daylight for comparing paint, with less fill so the furniture casts readable shadows.
    for light in bpy.data.lights:
        light.color = (1, 1, 1)
    bpy.data.lights["Rebote del techo"].energy *= 0.55
    sun.energy = 1.65
    sun.angle = 0.18
    back.inputs["Strength"].default_value = 0.50
    back.inputs["Color"].default_value = (1, 1, 1, 1)
if args.view == "mesa-pano":
    sky = world.node_tree.nodes.new("ShaderNodeBackground")
    sky.inputs["Color"].default_value = color("dde9f1")
    sky.inputs["Strength"].default_value = 2.4
    visible = world.node_tree.nodes.new("ShaderNodeLightPath")
    blend = world.node_tree.nodes.new("ShaderNodeMixShader")
    links = world.node_tree.links
    links.new(visible.outputs["Is Camera Ray"], blend.inputs[0])
    links.new(back.outputs[0], blend.inputs[1])
    links.new(sky.outputs[0], blend.inputs[2])
    links.new(blend.outputs[0], world.node_tree.nodes.get("World Output").inputs["Surface"])
sc.world = world
sc.render.engine = "CYCLES"
sc.cycles.samples = args.samples
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 8
sc.cycles.diffuse_bounces = 5
sc.cycles.glossy_bounces = 3
sc.cycles.transparent_max_bounces = 8
sc.cycles.adaptive_threshold = 0.035 if args.samples >= 32 else 0.075
if not args.cpu:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = kind
            prefs.refresh_devices()
            matches = [d for d in prefs.devices if d.type == kind]
            if matches:
                for d in prefs.devices:
                    d.use = d.type == kind
                sc.cycles.device = "GPU"
                break
        except (RuntimeError, TypeError):
            continue
cd = bpy.data.cameras.new("Cámara")
cam = bpy.data.objects.new("Cámara", cd)
sc.collection.objects.link(cam)
sc.camera = cam
cd.clip_start = 0.025
cd.clip_end = 160
if args.view in ("pano", "mesa-pano"):
    cd.type = "PANO"
    cd.panorama_type = "EQUIRECTANGULAR"
    cam.location = {
        "centro": (-0.42, -0.19, 1.55),
        "umbral": (1.66, -3.235, 1.56),
        "corredera": (0.04, 3.225, 1.56),
    }[args.camera] if args.view == "pano" else (1.76, 4.12, 1.56)
    cam.rotation_euler = (pi / 2, 0, 0)
    sc.render.resolution_y = args.width // 2
elif args.view in ("planta", "mesa-planta"):
    for o in sc.objects:
        if o.name.startswith(
            (
                "Techo continuo",
                "Porche · cubierta",
                "Porche · perfil frontal",
                "Aspa del ventilador",
                "Vástago del ventilador",
                "Motor del ventilador",
                "Aro de downlight",
                "Óptica de downlight",
                "Galería de cortinas",
                "Detector del techo",
                "Dintel",
                "Tapajuntas superior",
                "Cornisa de pared",
            )
        ):
            o.hide_render = True
        # Ver desde arriba el grosor de paredes, hojas y corredera sin ocultar
        # el hueco con la cornisa, la caja del dintel o el cabezal del marco.
        if o.location.z > 2.0 and o.name.startswith(
            (
                "Marco horizontal ventana",
                "Perfil horizontal corredera",
            )
        ):
            o.hide_render = True
    cd.type = "ORTHO"
    cd.ortho_scale = 7.65
    cam.location = (0, 0.06, 8)
    cam.rotation_euler = (0, 0, 0)
    area("Luz de planta", (-2, -2, 7), (0, 0, 0), 400, 6, 6, (1, 0.96, 0.91))
    sc.render.resolution_y = round(args.width * 1.16)
    if porch_study:
        cam.location = (0, 4.98, 8)
        cd.ortho_scale = 6.9
        sc.render.resolution_y = round(args.width * 0.65)
else:
    locations = {
        "mesa-salon": ((1.76, 3.59, 1.56), (-0.75, 5.28, 0.76)),
        "mesa-jardin": ((0.76, 9.30, 1.56), (-0.35, 4.55, 1.08)),
        "acceso": ((1.66, -3.235, 1.56), (-0.08, 1.70, 1.23)),
        "porche": ((0.04, 3.225, 1.56), (0.00, -2.20, 1.19)),
        "chimenea": ((1.37, -0.43, 1.56), (-2.20, 0.69, 1.25)),
        "sofa": ((-2.10, -.18, 1.30), (2.31, .10, .65)),
        "comedor": ((-0.32, 1.82, 1.55), (-0.14, -2.40, 1.20)),
    }
    if cinema:
        view = study["cameras"][args.view.removeprefix("cine-")]
        pos = (-X + view["distance"]/100, view["centreY"]/100, view["eye"]/100)
        target = (-X, pos[1], pos[2])
    else:
        pos, target = locations[args.view]
    cam.location = pos
    cam.rotation_euler = (
        (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    )
    cd.lens = 36 * view["distance"]/view["span"] if cinema else 24.0
    cd.sensor_width = 36.0
    cd.sensor_fit = "HORIZONTAL"
    sc.render.resolution_y = round(args.width * (9/16 if cinema else 2/3))
sc.render.resolution_x = args.width
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = -0.50 if args.neutral_light else -0.87
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 93
args.output.parent.mkdir(exist_ok=True, parents=True)
sc.render.filepath = str(args.output.resolve())
print(
    f"Escena: {len(sc.objects)} objetos, {args.view}, {sc.render.resolution_x} × {sc.render.resolution_y}.",
    flush=True,
)
if args.neutral_light and not cinema:
    from tempfile import TemporaryDirectory
    from PIL import Image, ImageChops

    layout = "sin" if args.sin_pufs else "con"
    mask_name = f"{args.camera}-{layout}.paint.webp"
    paint_mask = args.output.with_name(mask_name)
    if not paint_mask.exists():
        paint_mask = HERE / "estudio" / mask_name
    with TemporaryDirectory() as work, Image.open(paint_mask) as mask:
        sc.render.image_settings.file_format = "PNG"
        sc.render.filepath = str(Path(work) / "daylight.png")
        bpy.ops.render.render(write_still=True)
        with Image.open(sc.render.filepath) as rendered:
            base = rendered.convert("RGB")
            walls, ceiling_mask, doors = mask.convert("RGB").split()
            coverage = ImageChops.add(ImageChops.add(walls, ceiling_mask), doors).resize(base.size, Image.Resampling.LANCZOS)
            # A color reference: retain relief and shadows, removing colored bounce
            # from the bare paint only. Furniture and ceramics retain their color.
            neutral = base.convert("L").convert("RGB")
            Image.composite(neutral, base, coverage).save(args.output, quality=94, subsampling=0)
elif not args.paint_mask:
    bpy.ops.render.render(write_still=True)
if args.view == "mesa-pano" and args.finish_mask:
    clean = mesh("Iluminación continua del porche",
                 [(-2.90, 3.495, -.003), (2.90, 3.495, -.003),
                  (2.90, 6.385, -.003), (-2.90, 6.385, -.003)],
                 [(0, 1, 2, 3)], mat("Arcilla de referencia", "bcbcbc", rough=.87))
    sc.render.resolution_percentage = 60
    sc.cycles.samples = min(18, args.samples)
    sc.render.filepath = str(args.output.with_suffix(".light.jpg").resolve())
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(clean, do_unlink=True)
    sc.render.resolution_percentage = 100
if args.finish_mask or args.paint_mask:
    # Rojo: pavimento. Verde: pared del comedor. El resto de la geometría
    # ocluye los acabados, incluidos muebles, molduras y huecos de puertas.
    def emission_mask(name, rgb):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        emit = m.node_tree.nodes.new("ShaderNodeEmission")
        emit.inputs["Color"].default_value = (*rgb, 1)
        m.node_tree.links.new(emit.outputs[0], m.node_tree.nodes["Material Output"].inputs["Surface"])
        return m

    black_mask = emission_mask("Oclusión", (0, 0, 0))
    if cinema:
        ceiling_mask = emission_mask("Techo", (0, 0, 1))
        sc.render.dither_intensity = 0
    if args.paint_mask:
        painted_walls = emission_mask("Pintura de paredes", (1, 0, 0))
        painted_ceiling = emission_mask("Pintura de techo", (0, 1, 0))
        painted_doors = emission_mask("Lacado fijo Neutral White", (0, 0, 1))
        clear_glazing = bpy.data.materials.new("Vidrio transparente para la máscara")
        clear_glazing.use_nodes = True
        transparent = clear_glazing.node_tree.nodes.new("ShaderNodeBsdfTransparent")
        clear_glazing.node_tree.links.new(transparent.outputs[0], clear_glazing.node_tree.nodes["Material Output"].inputs["Surface"])
    else:
        floor_mask = emission_mask("Arcilla", (1, 0, 0))
        wall_mask = emission_mask("Pared del comedor", (0, 1, 0))
    porch_facade = emission_mask("Fachada del porche", (0, 0, 1)) if args.view == "mesa-pano" else None
    for obj in sc.objects:
        if obj.type == "LIGHT":
            obj.hide_render = True
        mask = black_mask
        if args.paint_mask and args.view == "mesa-pano":
            if obj.name.startswith(("Porche · pared lateral", "Muro jardín", "Dintel jardín", "Jardín · tapia")):
                mask = painted_walls
            elif obj.name.startswith("Porche · cubierta"):
                mask = painted_ceiling
            elif obj.active_material == glass:
                mask = clear_glazing
        elif args.paint_mask:
            if obj.name.startswith(("Pared longitudinal", "Muro jardín", "Dintel jardín", "Pared comedor", "Dintel interior", "Cornisa de pared")):
                mask = painted_walls
            elif obj.name.startswith("Techo continuo"):
                mask = painted_ceiling
            elif obj.active_material == door_paint:
                mask = painted_doors
            elif obj.active_material == glass:
                mask = clear_glazing
        elif args.view == "mesa-pano":
            if obj.name.startswith("Porche · pared lateral"):
                mask = wall_mask
            elif obj.name.startswith("Muro jardín"):
                mask = porch_facade
            elif obj.active_material == glass:
                # The table must transmit the coverage of the ground beneath it.
                continue
        elif cinema and obj.name.startswith(("Pared longitudinal", "Muro jardín", "Dintel jardín", "Cornisa de pared")):
            mask = wall_mask
        elif cinema and obj.name.startswith("Techo continuo"):
            mask = ceiling_mask
        elif obj == tiles or obj.name.startswith("Base de juntas de arcilla"):
            mask = floor_mask
        elif obj.name.startswith(("Pared comedor", "Dintel interior")):
            mask = wall_mask
        for slot in obj.material_slots:
            slot.material = mask
    if args.view == "mesa-pano" and args.paint_mask:
        sky.inputs["Strength"].default_value = 0
    if args.view == "mesa-pano" and args.finish_mask:
        mesh("Pavimento entre umbral y raíl",
             [(-2.90, 3.495, -.003), (2.90, 3.495, -.003),
              (2.90, 6.385, -.003), (-2.90, 6.385, -.003)],
             [(0, 1, 2, 3)], floor_mask)
    back.inputs["Strength"].default_value = 0
    sc.view_settings.view_transform = "Raw"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0
    sc.cycles.use_denoising = False
    sc.cycles.samples = 4
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    suffix = ".paint.png" if args.paint_mask else ".mask.png"
    sc.render.filepath = str(args.output.with_suffix(suffix).resolve())
    bpy.ops.render.render(write_still=True)
if args.floor_pass:
    from bpy_extras.object_utils import world_to_camera_view

    # Metros sobre la cara del pavimento. El eje V crece del salón al césped.
    quad = []
    for x, y in ((-0.5, 4.65), (0.5, 4.65), (0.5, 5.65), (-0.5, 5.65)):
        ndc = world_to_camera_view(sc, cam, Vector((x, y, -0.0035)))
        quad.append([round(ndc.x, 9), round(1 - ndc.y, 9)])
    camera_key = args.view.removeprefix("mesa-")
    calibration = f"window.porchCalibration ??= {{}};\nwindow.porchCalibration.{camera_key} = {json.dumps(quad)};\n"
    args.output.with_name(f"camara-{camera_key}.js").write_text(calibration)

    def flat_mask(name, value):
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        nodes = material.node_tree.nodes
        output = nodes.get("Material Output")
        emission = nodes.new("ShaderNodeEmission")
        emission.inputs["Color"].default_value = (value, value, value, 1)
        material.node_tree.links.new(emission.outputs[0], output.inputs["Surface"])
        return material

    black = flat_mask("Máscara · opaco", 0)
    white = flat_mask("Máscara · suelo", 1)
    # El vidrio puede transmitir el color del suelo bajo el tablero.
    for ob in sc.objects:
        if ob.type == "LIGHT":
            ob.hide_render = True
        for slot in ob.material_slots:
            if slot.material != glass:
                slot.material = black
    sc.world.use_nodes = True
    sc.world.node_tree.nodes.get("Background").inputs["Strength"].default_value = 0
    mesh(
        "Raíl a fachada · máscara del pavimento",
        [
            (-2.90, 3.495, -0.0030),
            (2.90, 3.495, -0.0030),
            (2.90, 6.385, -0.0030),
            (-2.90, 6.385, -0.0030),
        ],
        [(0, 1, 2, 3)],
        white,
    )
    sc.view_settings.view_transform = "Raw"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0
    sc.cycles.use_denoising = False
    sc.cycles.samples = 8
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "BW"
    sc.render.filepath = str(
        args.output.with_name(args.output.stem + "-mask.png").resolve()
    )
    bpy.ops.render.render(write_still=True)
    # Un PNG indexado almacena la cobertura directamente en el canal alfa.
    from PIL import Image

    mask_path = Path(sc.render.filepath)
    with Image.open(mask_path) as rendered:
        coverage = rendered.convert("L").point(
            lambda n: 0 if n <= 2 else 255 if n >= 253 else n
        )
    mask = Image.frombytes("P", coverage.size, coverage.tobytes())
    mask.putpalette([255, 255, 255] * 256)
    mask.save(mask_path, transparency=bytes(range(256)), optimize=True)


if args.view == "pano" and not args.paint_mask:
    # Inserción de un segmento XMP APP1: preserva el flujo JPEG del render sin recomprimirlo.
    width, height = sc.render.resolution_x, sc.render.resolution_y
    import struct

    raw = args.output.read_bytes()
    if raw[:2] != b"\xff\xd8":
        raise ValueError("Se esperaba un JPEG")
    xml = (
        f'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/" GPano:ProjectionType="equirectangular" GPano:UsePanoramaViewer="True" GPano:FullPanoWidthPixels="{width}" GPano:FullPanoHeightPixels="{height}" GPano:CroppedAreaImageWidthPixels="{width}" GPano:CroppedAreaImageHeightPixels="{height}" GPano:CroppedAreaLeftPixels="0" GPano:CroppedAreaTopPixels="0"/></rdf:RDF></x:xmpmeta>'
    ).encode()
    payload = b"http://ns.adobe.com/xap/1.0/\0" + xml
    args.output.write_bytes(
        raw[:2] + b"\xff\xe1" + struct.pack(">H", len(payload) + 2) + payload + raw[2:]
    )
