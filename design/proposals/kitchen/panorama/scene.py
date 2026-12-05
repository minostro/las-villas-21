"""Cocina en L de Villa 21. Modelo de comparación a escala (metros).

Desde esta carpeta, con Python 3.13, bpy 5.1.1 y Pillow:
    python scene.py
    python scene.py --sin-mesa --output cocina-sin-mesa.jpg
    python scene.py --fotografico --samples 96 --output cocina-fotografica.jpg
    python scene.py --fotografico --sin-mesa --samples 96 --output cocina-fotografica-sin-mesa.jpg
    python scene.py --view acceso --width 1650 --samples 48 --output modelo-acceso.jpg
    python scene.py --view inverso --width 1650 --samples 48 --output modelo-inverso.jpg
    python scene.py --view fregadero --fotografico --width 1650 --samples 48 --output modelo-fregadero.jpg
    python scene.py --view planta --width 1150 --samples 48 --output planta-mobiliario.jpg

El origen es el centro del rectángulo envolvente en el suelo. +Y mira hacia
la fachada con ventana y salida a la terraza de acceso. −X es el frente de
cocción; +X es el frente de vitrina y lavado. El retorno del aseo ocupa el
rincón posterior derecho visto hacia la ventana. No es una planta rectangular.

Planta baja, plans/dimensioned-floor-plans.jpg. La cota impresa de 5,30 m
va del eje dibujado del tabique junto al salón hasta la línea exterior de la
fachada. Se estiman luz interior de 4,93 m y anchura del cuerpo principal
de 3,22 m, esta última por proporción a los 6,05 m de la crujía del porche.
El retorno junto al aseo mide aproximadamente 1,40 × 1,30 m. Medir huecos,
altura de techo, profundidad de aparatos, corredor y muebles en obra.

Distribución observada: site/photos/building-survey/page-38-image178.jpg
(cocción y fregadero), page-38-image179.jpg (mesa y puerta exterior),
page-38-image180.jpg (lavado/vitrina); page-28-image133.jpg (radiador, salón y pasillo);
page-18-image90.jpg y page-18-image91.jpg (ventana, contraventanas);
site/walkthroughs/IMG_2963.mp4 @ 00:04–00:05.5 (pasillo adyacente); site/photos/appraisal/page-31-im35.jpg
(vista hacia la fachada). Referencia de acabado y estado inicial verificado en
../selector/selector.js: TA003 de 15 × 15 cm, damero T2/1A; pared TA030 de
15 × 5 cm, 1A vertical; blanco neutro, carpintería miel, vidrio esmerilado.
Los muebles son una reconstrucción visual para comparar, sin despiece de taller.

Las dos panorámicas comparten cámara (−0,04, −0,74, 1,55), lente esférica y
posición de toda la obra fija. Con --sin-mesa se ocultan el vuelo de granito,
su soporte y las dos sillas. El tramo fijo, la encimera y la vitrina se conservan.
Las cámaras rectilíneas usan objetivo de 24 mm de formato completo, 73,74°
horizontales, ojo a 1,55 m. Sus posiciones y puntos de mira están al pie del
guion. La realización fotográfica usa las mismas lentes y geometría. Su
granito toma una muestra del propio informe, pág. 38 img. 178. El grano cerámico
procede de los muestrarios de fabricante T2/1A, con escala de pieza invariable.
"""

import argparse
import itertools
import math
import random
import struct
import sys
import tempfile
from contextlib import contextmanager
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Euler, Matrix, Vector

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--width", type=int)
parser.add_argument("--samples", type=int)
parser.add_argument(
    "--view",
    choices=("pano", "acceso", "inverso", "planta", "fregadero"),
    default="pano",
)
parser.add_argument("--sin-mesa", action="store_true")
parser.add_argument(
    "--fotografico",
    action="store_true",
    help="Texturas fotográficas y luz de día calibrada; conserva toda la geometría",
)
parser.add_argument(
    "--check-layout",
    action="store_true",
    help="Comprueba los elementos fijos de la cocina sin generar imágenes",
)
parser.add_argument("--cpu", action="store_true")
parser.add_argument("--output", type=Path)
args = parser.parse_args(
    sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
)
if args.view == "pano":
    preview_name = {
        (False, False): "cocina-360",
        (False, True): "cocina-sin-mesa",
        (True, False): "cocina-fotografica",
        (True, True): "cocina-fotografica-sin-mesa",
    }[args.fotografico, args.sin_mesa]
    default_width = 5120
    default_samples = 96 if args.fotografico else 64
else:
    preview_name = {
        "acceso": "modelo-acceso",
        "inverso": "modelo-inverso",
        "planta": "planta-mobiliario",
        "fregadero": "modelo-fregadero",
    }[args.view]
    default_width = 1150 if args.view == "planta" else 1650
    default_samples = 48
if args.output is None:
    args.output = HERE / (preview_name + ".jpg")
if args.width is None:
    args.width = default_width
if args.samples is None:
    args.samples = default_samples
if args.width < 2 or args.samples < 1 or (args.view == "pano" and args.width % 2):
    parser.error(
        "Se requiere anchura positiva, par en una panorámica, y al menos una muestra"
    )
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
scratch = tempfile.TemporaryDirectory(prefix="villa21-cocina-")

basis = Matrix.Identity(4)
rng = random.Random(21038)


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


# Acabados y elementos de obra.
white = mat("Melamina laqueada blanco neutro", "ecece6", rough=0.38)
edgewhite = mat("Remates satinados", "e0e0d9", rough=0.36)
shell = mat("Cuerpo de mueble", "d8d6cb", rough=0.57)
ceil = mat("Pintura de techo", "eee9e0", "faf8ee", rough=0.85)
grout = mat("Junta cálida", "c6b8a5", rough=0.85)
honey = {
    a: mat("Carpintería de miel " + a, "82502a", "bb853e", "wood", 0.36, a)
    for a in "xyz"
}
chrome = mat("Acero cromado", "b4bdc0", rough=0.19, metal=0.91)
inox = mat("Acero cepillado", "9aa0a2", rough=0.34, metal=0.83)
dark = mat("Goma grafito", "2e3332", rough=0.40)
gloss = mat("Vidrio ahumado de horno", "1c2528", rough=0.13, metal=0.42)
ceramic = mat("Loza blanca", "f3f0e7", rough=0.30)
linen = mat("Lino crudo", "c0b194", "e9d8b8", "cloth", 0.80)
chaircloth = mat("Asiento blanco", "cfc6b6", "e6dfd0", "cloth", 0.71)
stone = mat("Granito moteado gris y pardo", "4b4540", "7c7464", rough=0.26)
ng = stone.node_tree.nodes
lk = stone.node_tree.links.new
tc = ng.new("ShaderNodeTexCoord")
noise = ng.new("ShaderNodeTexNoise")
noise.inputs["Scale"].default_value = 178
noise.inputs["Detail"].default_value = 1.8
lk(tc.outputs["Object"], noise.inputs["Vector"])
r = ng.new("ShaderNodeValToRGB")
r.color_ramp.elements[0].position = 0.25
r.color_ramp.elements[0].color = color("1f211e")
r.color_ramp.elements[1].position = 0.79
r.color_ramp.elements[1].color = color("8f8776")
for q, h in [(0.42, "302e2c"), (0.53, "544b43"), (0.62, "6f695e"), (0.68, "a49a87")]:
    r.color_ramp.elements.new(q).color = color(h)
lk(noise.outputs["Fac"], r.inputs["Fac"])
lk(r.outputs[0], ng.get("Principled BSDF").inputs["Base Color"])


def image_patch(name, source, rect, size):
    from PIL import Image, ImageOps

    with Image.open(source) as source_image:
        patch = (
            source_image.convert("RGB")
            .crop(rect)
            .resize(size, Image.Resampling.LANCZOS)
        )
        w, h = patch.size
        repeat = Image.new("RGB", (2 * w, 2 * h))
        repeat.paste(patch, (0, 0))
        repeat.paste(ImageOps.mirror(patch), (w, 0))
        repeat.paste(ImageOps.flip(repeat.crop((0, 0, 2 * w, h))), (0, h))
    f = Path(scratch.name) / (name + ".png")
    repeat.save(f)
    return bpy.data.images.load(str(f))


if args.fotografico:
    # Granito de la propia casa, añadido a la trama mineral procedural en escala
    # de unos 15 cm por muestra. Se usa proyección en caja también en los cantos.
    ref = image_patch(
        "granito",
        ROOT / "site/photos/building-survey/page-38-image178.jpg",
        (421, 405, 494, 431),
        (75, 56),
    )
    mp = ng.new("ShaderNodeVectorMath")
    mp.operation = "SCALE"
    mp.inputs["Scale"].default_value = 4.0
    lk(tc.outputs["Object"], mp.inputs[0])
    tx = ng.new("ShaderNodeTexImage")
    tx.image = ref
    tx.projection = "BOX"
    tx.projection_blend = 0.12
    lk(mp.outputs[0], tx.inputs["Vector"])
    grade = ng.new("ShaderNodeHueSaturation")
    grade.inputs["Value"].default_value = 0.48
    grade.inputs["Saturation"].default_value = 0.67
    lk(tx.outputs["Color"], grade.inputs["Color"])
    mt = ng.new("ShaderNodeMixRGB")
    mt.inputs[0].default_value = 0.72
    lk(r.outputs[0], mt.inputs[1])
    lk(grade.outputs[0], mt.inputs[2])
    bs = ng.get("Principled BSDF")
    lk(mt.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 0.225
    bs.inputs["Coat Weight"].default_value = 0.23
    bs.inputs["Coat Roughness"].default_value = 0.18
    rr = ng.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value = 0.16
    rr.inputs["To Max"].default_value = 0.30
    lk(noise.outputs["Fac"], rr.inputs["Value"])
    lk(rr.outputs[0], bs.inputs["Roughness"])
    # Esmalte, tiradores y acero del frigorífico mantienen acabados diferentes.
    white.node_tree.nodes.get("Principled BSDF").inputs[
        "Coat Weight"
    ].default_value = 0.18
    steel = inox.node_tree.nodes.get("Principled BSDF")
    steel.inputs["Anisotropic"].default_value = 0.46


def glassmat(name, rough, frost=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nd = nt.nodes
    out = nd.get("Material Output")
    if frost:
        p = nd.get("Principled BSDF")
        p.inputs["Base Color"].default_value = color("ecece5")
        p.inputs["Transmission Weight"].default_value = 0.985
        p.inputs["IOR"].default_value = 1.38
        p.inputs["Roughness"].default_value = rough
        # La fracción directa junto al vidrio rugoso permite ver la vajilla
        # como siluetas difusas bajo la luz que alcanza las baldas.
        mix = nd.new("ShaderNodeMixShader")
        mix.inputs[0].default_value = 0.31
        tr = nd.new("ShaderNodeBsdfTransparent")
        nt.links.new(p.outputs[0], mix.inputs[1])
        nt.links.new(tr.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs[0])
    else:
        trans = nd.new("ShaderNodeBsdfTransparent")
        g = nd.new("ShaderNodeBsdfGlossy")
        g.inputs["Roughness"].default_value = 0.06
        mix = nd.new("ShaderNodeMixShader")
        mix.inputs[0].default_value = 0.037
        nt.links.new(trans.outputs[0], mix.inputs[1])
        nt.links.new(g.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs[0])
    return m


clear = glassmat("Cristal claro de la casa", 0.03)
frost = glassmat("Cristal esmerilado de elevables", 0.20, True)


def tilemat(code):
    m = mat("Cerámica TERRA " + code, "c6ae90", "d6bea0", rough=0.59)
    nd = m.node_tree.nodes
    links = m.node_tree.links.new
    t = nd.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(
        str(HERE.parent / "selector" / "muestras" / (code + ".webp"))
    )
    coord = nd.new("ShaderNodeTexCoord")
    links(coord.outputs["UV"], t.inputs["Vector"])
    att = nd.new("ShaderNodeAttribute")
    att.attribute_name = "matiz"
    mix = nd.new("ShaderNodeMixRGB")
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value = 1
    links(t.outputs["Color"], mix.inputs[1])
    links(att.outputs["Color"], mix.inputs[2])
    links(mix.outputs[0], nd.get("Principled BSDF").inputs["Base Color"])
    if args.fotografico:
        # Recorte central de la pieza aislada, disponible con la misma
        # terracota en T2 y 1A. Solo aporta micrograno; la paleta y las
        # dimensiones de TA003 y TA030 siguen viniendo de sus propios datos.
        grain = image_patch(
            "tierra-" + code,
            ROOT / "materials/terra" / (code + "-ta018-official.webp"),
            (614, 461, 755, 590),
            (141, 129),
        )
        tex = nd.new("ShaderNodeTexImage")
        tex.image = grain
        links(coord.outputs["UV"], tex.inputs["Vector"])
        bw = nd.new("ShaderNodeRGBToBW")
        links(tex.outputs["Color"], bw.inputs["Color"])
        bwscale = nd.new("ShaderNodeMath")
        bwscale.operation = "MULTIPLY"
        bwscale.inputs[1].default_value = 0.001
        links(bw.outputs[0], bwscale.inputs[0])
        bm = nd.new("ShaderNodeBump")
        bm.inputs["Strength"].default_value = 0.25
        bm.inputs["Distance"].default_value = 0.42
        links(bwscale.outputs[0], bm.inputs["Height"])
        prev = nd.get("Principled BSDF").inputs["Normal"].links[0].from_socket
        links(prev, bm.inputs["Normal"])
        links(bm.outputs[0], nd.get("Principled BSDF").inputs["Normal"])
        grainmix = nd.new("ShaderNodeMixRGB")
        grainmix.blend_type = "SOFT_LIGHT"
        grainmix.inputs[0].default_value = 0.26
        links(mix.outputs[0], grainmix.inputs[1])
        links(bw.outputs[0], grainmix.inputs[2])
        links(grainmix.outputs[0], nd.get("Principled BSDF").inputs["Base Color"])
    return m


sand, ivory = tilemat("1A"), tilemat("T2")


def tiles(name, start, u, v, normal, bounds, step, checker=False):
    origin = Vector(start)
    u = Vector(u)
    v = Vector(v)
    normal = Vector(normal)
    a, b, c, d = bounds
    w, h = step
    vs = []
    faces = []
    uvs = []
    tints = []
    idx = []
    for i in range(math.floor(a / w), math.ceil(b / w)):
        low = max(a, i * w + 0.0008)
        high = min(b, (i + 1) * w - 0.0008)
        if high - low <= 0.001:
            continue
        for j in range(math.floor(c / h), math.ceil(d / h)):
            bottom = max(c, j * h + 0.0008)
            top = min(d, (j + 1) * h - 0.0008)
            if top - bottom <= 0.001:
                continue
            base = len(vs)
            qt = rng.uniform(0.945, 1.025)
            q = rng.randrange(4)
            for margin, elev in [(0, 0.0013), (0.0007, 0.0028)]:
                for x, y in [
                    (low + margin, bottom + margin),
                    (high - margin, bottom + margin),
                    (high - margin, top - margin),
                    (low + margin, top - margin),
                ]:
                    vs.append(origin + u * x + v * y + elev * normal)
                    tints.append(qt)
            curr = (i + j) % 2 if checker else 0
            for ids in (
                (0, 1, 5, 4),
                (1, 2, 6, 5),
                (2, 3, 7, 6),
                (3, 0, 4, 7),
                (4, 5, 6, 7),
            ):
                faces.append(tuple(base + k for k in ids))
                idx.append(curr)
                uvquads = [(0.04, 0.04), (0.96, 0.04), (0.96, 0.96), (0.04, 0.96)]
                for k in ids:
                    uvs.extend(uvquads[(k + q) % 4])
    if not vs:
        return
    o = mesh(name, vs, faces, sand)
    o.data.materials.append(ivory)
    o.data.polygons.foreach_set("material_index", idx)
    uv = o.data.uv_layers.new()
    uv.data.foreach_set("uv", uvs)
    at = o.data.color_attributes.new(name="matiz", domain="POINT", type="FLOAT_COLOR")
    at.data.foreach_set("color", [q for t in tints for q in (t, t, t, 1.0)])


W, D, H = 3.22, 4.93, 2.60
X, Y = W / 2, D / 2
notch_x, notch_y = 0.21, -1.165
outline = [(-X, -Y), (notch_x, -Y), (notch_x, notch_y), (X, notch_y), (X, Y), (-X, Y)]


def horizontal_polygon(name, poly, z, m):
    return mesh(name, [(x, y, z) for x, y in poly], [tuple(range(len(poly)))], m)


horizontal_polygon("Placa bajo cerámica", outline, -0.001, grout)
tiles(
    "TERRA TA003 · damero en cuerpo principal",
    (0, 0, 0),
    (1, 0, 0),
    (0, 1, 0),
    (0, 0, 1),
    (-X, X, notch_y, Y),
    (0.15, 0.15),
    True,
)
tiles(
    "TERRA TA003 · prolongación hacia salón",
    (0, 0, 0),
    (1, 0, 0),
    (0, 1, 0),
    (0, 0, 1),
    (-X, notch_x, -Y, notch_y),
    (0.15, 0.15),
    True,
)
horizontal_polygon("Techo continuo", outline, H, ceil)
# Huecos por distancia a lo largo de cada tramo. Las puertas quedan conectadas
# a espacios adyacentes, y las juntas se alinean en torno a cada hueco.
openings = {
    0: [(0.97, 1.64, 0, 2.05)],
    3: [(0.185, 0.91, 0, 2.06)],
    4: [(0.42, 1.12, 0, 2.105), (1.46, 2.85, 1.13, 2.18)],
}
for k, i in enumerate(outline):
    a = Vector((*i, 0))
    b = Vector((*outline[(k + 1) % len(outline)], 0))
    u = (b - a).normalized()
    norm = Vector((-u.y, u.x, 0))
    length = (b - a).length
    angle = math.atan2(u.y, u.x)
    op = openings.get(k, [])
    divs = sorted({0, length, *[n for o in op for n in o[:2]]})
    for left, right in itertools.pairwise(divs):
        if right - left < 0.001:
            continue
        gap = next((o for o in op if o[0] < (left + right) / 2 < o[1]), None)
        spans = [(0, gap[2]), (gap[3], H)] if gap else [(0, H)]
        for low, high in spans:
            if high - low < 0.001:
                continue
            middle = a + u * (left + right) / 2 - norm * 0.060
            middle.z = (low + high) / 2
            box(
                "Dintel de obra" if low > 0 else "Pared de obra",
                middle,
                (right - left, 0.12, high - low),
                grout,
                0.001,
                rot=(0, 0, angle),
            )
            tiles(
                "Revestimiento TA030 · 1A vertical",
                a,
                u,
                (0, 0, 1),
                norm,
                (left, right, low, high),
                (0.05, 0.15),
            )


# Carpintería de accesos. Local X cruza el hueco; cara vista hacia −Y.
def glazed_door(width, angle, solid=False):
    center = width / 2
    with frame(-width / 2, 0, 0, angle):
        for x in [0.043, width - 0.043]:
            box(
                "Larguero de hoja",
                (x, 0, 1.015),
                (0.086, 0.042, 2.03),
                honey["z"],
                0.005,
            )
        box(
            "Zócalo de puerta",
            (center, 0, 0.24),
            (width - 0.14, 0.043, 0.48),
            honey["x"],
            0.005,
        )
        box(
            "Cuarterón de madera",
            (center, -0.027, 0.255),
            (width - 0.22, 0.019, 0.286),
            honey["x"],
            0.012,
        )
        for z, h in [(1.98, 0.10), (0.51, 0.06), (1.26, 0.034)]:
            box(
                "Travesaño de hoja",
                (center, 0, z),
                (width - 0.16, 0.047, h),
                honey["x"],
                0.004,
            )
        box(
            "Montante de hoja",
            (center, 0, 1.23),
            (0.025, 0.037, 1.46),
            honey["z"],
            0.003,
        )
        box(
            "Vidrio de puerta", (center, 0, 1.23), (width - 0.17, 0.003, 1.46), clear, 0
        )
        if solid:
            box(
                "Hojas alistadas de madera",
                (center, 0.01, 1.22),
                (width - 0.16, 0.022, 1.48),
                honey["z"],
                0.005,
            )
        for s in (-1, 1):
            rod(
                "Roseta de manilla",
                (width - 0.064, s * 0.020, 0.94),
                (width - 0.064, s * 0.038, 0.94),
                0.025,
                0.024,
                chrome,
            )
            rod(
                "Codo de manilla",
                (width - 0.064, s * 0.038, 0.94),
                (width - 0.064, s * 0.067, 0.94),
                0.011,
                0.010,
                chrome,
            )
            rod(
                "Manilla",
                (width - 0.064, s * 0.067, 0.94),
                (width - 0.15, s * 0.067, 0.94),
                0.011,
                0.009,
                chrome,
            )


def doorway(x, y, rotation, width, angle, solid=False):
    with frame(x, y, 0, rotation):
        for s in (-1, 1):
            box(
                "Jamba de acceso",
                (s * (width / 2 + 0.011), 0, 1.033),
                (0.044, 0.145, 2.066),
                honey["z"],
                0.004,
            )
            box(
                "Tapajuntas de acceso",
                (s * (width / 2 + 0.032), -0.062, 1.049),
                (0.057, 0.035, 2.098),
                honey["z"],
                0.004,
            )
        box(
            "Dintel de carpintería",
            (0, 0, 2.045),
            (width + 0.085, 0.14, 0.067),
            honey["x"],
            0.004,
        )
        glazed_door(width - 0.028, angle, solid)


# El paso al salón se mantiene abierto. La puerta de la terraza, cerrada, y
# la puerta vidriada al pasillo, abierta como en la fotografía de p.28.
doorway(-0.305, -Y, pi, 0.67, math.radians(-84))
doorway(X, notch_y + 0.5475, -pi / 2, 0.725, math.radians(-76))
doorway(0.84, Y, pi, 0.70, 0)
# Continuidad visible de dos estancias tras los pasos interiores.
softwall = mat("Enlucido de pasillo", "e2d5be", "eee5d4", rough=0.73)
hallfloor = mat("Pavimento contiguo", "b99275", "d4b69c", rough=0.68)
box("Salón contiguo · suelo", (-0.4, -3.85, -0.045), (3.25, 2.9, 0.09), hallfloor)
box("Salón contiguo · pared", (-0.4, -5.24, 1.35), (3.25, 0.12, 2.7), softwall)
for s in (-1, 1):
    box(
        "Salón contiguo · retorno",
        (-0.4 + s * 1.59, -3.85, 1.35),
        (0.11, 2.9, 2.7),
        softwall,
    )
box("Salón contiguo · techo", (-0.4, -3.85, 2.66), (3.24, 2.9, 0.09), ceil)
box(
    "Mesa al fondo del salón",
    (-0.87, -4.43, 0.74),
    (1.40, 0.75, 0.054),
    honey["x"],
    0.022,
)
# Respaldo de una silla del comedor que asoma por la puerta al fondo.
with frame(-0.74, -3.93):
    box("Comedor · silla visible", (0, 0, 0.446), (0.41, 0.37, 0.036), linen, 0.012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod(
                "Comedor · pata de silla",
                (sx * 0.19, sy * 0.18, 0.015),
                (sx * 0.165, sy * 0.14, 0.435),
                0.014,
                0.020,
                honey["z"],
            )
        rod(
            "Comedor · respaldo de silla",
            (sx * 0.165, 0.14, 0.425),
            (sx * 0.175, 0.204, 0.796),
            0.016,
            0.019,
            honey["z"],
        )
    for z in [0.585, 0.755]:
        box(
            "Comedor · listón de silla",
            (0, 0.181, z),
            (0.36, 0.032, 0.066),
            honey["x"],
            0.009,
        )
for xx in [-1.40, -0.33]:
    for yy in [-4.18, -4.68]:
        rod(
            "Pata mesa del salón",
            (xx, yy, 0.005),
            (xx, yy, 0.72),
            0.025,
            0.038,
            honey["z"],
        )
box("Pasillo · suelo", (2.30, -0.60, -0.04), (1.42, 3.8, 0.08), hallfloor)
box("Pasillo · pared", (3.00, -0.60, 1.30), (0.10, 3.8, 2.60), softwall)
box("Pasillo · techo", (2.30, -0.60, 2.62), (1.42, 3.8, 0.07), ceil)
for s in (-1, 1):
    box("Pasillo · retorno", (2.3, -0.6 + s * 1.90, 1.30), (1.43, 0.10, 2.60), softwall)
# Hojas de madera del distribuidor, visibles por la puerta acristalada.
with frame(2.94, -0.66, 0, -pi / 2):
    for cx in [-0.39, 0.39]:
        box(
            "Puerta del pasillo al fondo",
            (cx, -0.012, 1.019),
            (0.746, 0.034, 2.03),
            honey["z"],
            0.008,
        )
        for siz, hz in [(0.65, 0.48), (0.82, 1.45)]:
            for sx in (-1, 1):
                box(
                    "Moldura puerta de pasillo",
                    (cx + sx * 0.267, -0.034, hz),
                    (0.034, 0.013, siz),
                    honey["z"],
                    0.006,
                )
                box(
                    "Moldura puerta de pasillo",
                    (cx, -0.034, hz + sx * siz / 2),
                    (0.538, 0.013, 0.032),
                    honey["x"],
                    0.005,
                )
        turned(
            "Pomo de pasillo",
            (cx + (0.28 if cx < 0 else -0.28), -0.044, 0.96),
            [(0, 0.018), (0.021, 0.022), (0.032, 0.016)],
            chrome,
            20,
            (pi / 2, 0, 0),
        )
# Entrada de aire y luz real a la terraza delantera; contraventanas de lamas,
# carpintería miel y estor de la propuesta.
with frame(-0.545, Y):
    winw, winh = 1.39, 1.05
    for s in (-1, 1):
        box(
            "Cerco de madera ventana",
            (s * 0.684, 0, 1.655),
            (0.064, 0.153, 1.095),
            honey["z"],
            0.005,
        )
    for z in [1.145, 2.16]:
        box(
            "Dintel o alféizar de ventana",
            (0, 0, z),
            (1.433, 0.154, 0.064),
            honey["x"],
            0.005,
        )
    for s in (-1, 1):
        cx = s * 0.333
        for sx in (-1, 1):
            box(
                "Montante ventana",
                (cx + sx * 0.31, -0.008, 1.657),
                (0.044, 0.057, 1.004),
                honey["z"],
                0.003,
            )
        for z in [1.19, 2.127]:
            box(
                "Travesaño ventana",
                (cx, -0.008, z),
                (0.642, 0.056, 0.055),
                honey["x"],
                0.004,
            )
        box("Vidrio de ventana", (cx, 0.005, 1.66), (0.595, 0.004, 0.902), clear, 0)
        for j in range(12):
            box(
                "Lama de contraventana",
                (cx, 0.095, 1.218 + j * 0.079),
                (0.619, 0.044, 0.036),
                honey["x"],
                0.003,
                rot=(math.radians(25), 0, 0),
            )
        for sx in (-1, 1):
            box(
                "Bastidor de contraventana",
                (cx + sx * 0.313, 0.092, 1.657),
                (0.039, 0.042, 0.995),
                honey["z"],
                0.003,
            )
    for j in range(5):
        box(
            "Pliegue del estor",
            (0, -0.093 - 0.010 * cos(j * pi), 2.182 - j * 0.089),
            (1.46, 0.048, 0.118),
            linen,
            0.019,
        )
    box("Caída del estor", (0, -0.093, 1.915), (1.46, 0.033, 0.534), linen, 0.009)
    box("Bajo del estor", (0, -0.113, 1.661), (1.46, 0.053, 0.025), linen, 0.008)
    curves(
        "Cadena del estor",
        [
            [
                (-0.748, -0.08, 2.13),
                (-0.755, -0.08, 1.46),
                (-0.74, -0.08, 1.433),
                (-0.724, -0.08, 1.46),
                (-0.728, -0.08, 2.13),
            ]
        ],
        honey["z"],
        0.0018,
    )
# Patio de acceso de la tasación, con losa clara y paredes blancas.
patio = mat("Pavimento existente de terraza", "c8c4b8", "e9e5d8", rough=0.72)
exterior = mat("Encalado exterior", "ebebe4", "f5f4e9", rough=0.81)
box("Terraza de acceso · piso", (0, 4.75, -0.085), (5.6, 4.7, 0.11), grout)
for ix in range(8):
    for iy in range(7):
        box(
            "Terraza · losa existente",
            ((ix - 3.5) * 0.70, 2.80 + iy * 0.68, -0.026),
            (0.697, 0.677, 0.035),
            patio,
            0.002,
        )
box("Patio · pared del fondo", (0, 7.2, 0.73), (5.65, 0.18, 1.47), exterior)
box("Patio · pared lateral", (2.77, 4.8, 1.0), (0.16, 4.85, 2.02), exterior)
# Jardinera del muro lateral del patio. Tasación p.33, im40.
box("Jardinera del patio", (2.43, 5.30, 0.191), (0.46, 3.54, 0.41), exterior, 0.028)
soil = mat("Tierra de jardinera", "605542", rough=0.93)
box("Tierra de jardinera", (2.43, 5.29, 0.403), (0.367, 3.43, 0.013), soil, 0.007)
garden_leaves = []
garden_faces = []
for j in range(10):
    xx = 2.43 + rng.uniform(-0.082, 0.082)
    yy = 3.72 + j * 0.343
    for i in range(8):
        az = 2 * pi * i / 8 + rng.uniform(-0.18, 0.18)
        dr = rng.uniform(0.058, 0.136)
        hi = rng.uniform(0.13, 0.36)
        fr = Vector((xx, yy, 0.407))
        to = Vector((xx + dr * cos(az), yy + dr * sin(az), 0.407 + hi))
        rod("Rama de la jardinera", fr, to, 0.004, 0.002, honey["z"])
        for k in range(4):
            q = fr.lerp(to, 0.3 + k * 0.14)
            a = az + (0.7 if k % 2 else -0.7)
            tip = q + Vector((0.056 * cos(a), 0.056 * sin(a), 0.033))
            mid = (q + tip) / 2
            v = Vector((-0.013 * sin(a), 0.013 * cos(a), 0.006))
            # Se agrupan las hojas en una única malla más abajo.
            n = len(garden_leaves)
            garden_leaves.extend((q, mid + v, tip, mid - v))
            garden_faces.append((n, n + 1, n + 2, n + 3))
mesh(
    "Hojas de jardinera",
    garden_leaves,
    garden_faces,
    mat("Verde de jardín", "4e6446", rough=0.75),
    smooth=True,
)
# En el retorno del aseo: radiador de módulos, barra de madera y paño.
with frame(0.86, notch_y, 0, pi):
    for i in range(8):
        xx = (i - 3.5) * 0.062
        box(
            "Radiador · elemento esmaltado",
            (xx, -0.076, 0.495),
            (0.058, 0.096, 0.68),
            white,
            0.018,
        )
        box(
            "Radiador · frente", (xx, -0.126, 0.495), (0.049, 0.024, 0.65), white, 0.011
        )
    for z in [0.196, 0.793]:
        rod(
            "Colector de radiador",
            (-0.234, -0.057, z),
            (0.234, -0.057, z),
            0.024,
            0.024,
            edgewhite,
        )
    rod(
        "Llave del radiador",
        (0.21, -0.055, 0.775),
        (0.30, -0.052, 0.776),
        0.015,
        0.016,
        chrome,
    )
    box(
        "Perchero de cocina", (0, -0.028, 1.55), (0.41, 0.040, 0.085), honey["x"], 0.035
    )
    for i in [-0.14, 0, 0.14]:
        rod(
            "Pomo de haya",
            (i, -0.04, 1.55),
            (i, -0.088, 1.56),
            0.018,
            0.027,
            honey["x"],
        )
    box(
        "Paño de lino",
        (0, -0.085, 1.33),
        (0.21, 0.036, 0.41),
        linen,
        0.014,
        rot=(0.02, -0.10, 0.01),
    )


# Métodos de carpintería. En los alzados, X recorre el frente y −Y sale
# de la pared hacia el usuario. Las piezas fijas comparten una única planta.
def pull(x, z, front, length=0.16, vertical=False):
    a = Vector((x, front - 0.006, z))
    dx, dz = (0, length / 2) if vertical else (length / 2, 0)
    for s in (-1, 1):
        p = a + Vector((s * dx, 0, s * dz))
        rod("Soporte de tirador", p, p + Vector((0, -0.026, 0)), 0.0052, 0.0052, chrome)
    p = a + Vector((-dx, -0.026, -dz))
    q = a + Vector((dx, -0.026, dz))
    rod("Tirador de barra cepillada", p, q, 0.007, 0.007, chrome)


def carcass(x, w, bottom, top, depth):
    z = (bottom + top) / 2
    for s in (-1, 1):
        box(
            "Costado de caja",
            (x + s * (w / 2 - 0.009), -depth / 2, z),
            (0.018, depth, top - bottom),
            white,
            0.002,
        )
    for z in [bottom + 0.009, top - 0.009]:
        box(
            "Base o techo de caja",
            (x, -depth / 2, z),
            (w - 0.035, depth, 0.018),
            white,
            0.002,
        )
    box(
        "Trasera de caja",
        (x, -0.010, (top + bottom) / 2),
        (w - 0.036, 0.018, top - bottom - 0.036),
        shell,
        0.002,
    )


def base(x, w, kind="door", depth=0.59):
    if kind != "corner":
        carcass(x, w, 0.109, 0.878, depth)
    box(
        "Zócalo retranqueado",
        (x, -depth + 0.064, 0.056),
        (w - 0.001, 0.044, 0.112),
        edgewhite,
        0.002,
    )
    front = -depth - 0.010
    rows = (
        [(0.123, 0.318), (0.327, 0.554), (0.564, 0.865)]
        if kind == "drawer"
        else [(0.123, 0.865)]
    )
    for low, hi in rows:
        box(
            "Frente de cajón" if kind == "drawer" else "Frente liso bajo",
            (x, front, (low + hi) / 2),
            (w - 0.006, 0.022, hi - low),
            white,
            0.004,
        )
        pull(x, hi - 0.048, front - 0.011, min(0.20, w * 0.50))


def blackhob(x):
    box(
        "Placa de encimera de gas",
        (x, -0.304, 0.917),
        (0.600, 0.51, 0.027),
        inox,
        0.013,
    )
    for xx in [-0.237, 0.0, 0.237]:
        curves(
            "Rejilla longitudinal de la placa",
            [[(x + xx, -0.533, 0.950), (x + xx, -0.076, 0.950)]],
            dark,
            0.004,
        )
    for yy in [-0.522, -0.304, -0.084]:
        curves(
            "Rejilla transversal de la placa",
            [[(x - 0.263, yy, 0.950), (x + 0.261, yy, 0.950)]],
            dark,
            0.004,
        )
    for sx, sy, sz in [
        (-0.143, -0.429, 0.088),
        (0.138, -0.433, 0.064),
        (-0.143, -0.192, 0.067),
        (0.138, -0.192, 0.074),
    ]:
        cy = sy
        cx = x + sx
        turned(
            "Quemador",
            (cx, cy, 0.932),
            [(0, sz * 0.80), (0.011, sz * 0.83), (0.018, sz * 0.72)],
            dark,
            32,
        )
        for t in range(4):
            a = t * pi / 2
            rod(
                "Soporte esmaltado",
                (cx + cos(a) * sz * 0.70, cy + sin(a) * sz * 0.70, 0.956),
                (cx + cos(a) * sz * 1.03, cy + sin(a) * sz * 1.03, 0.957),
                0.004,
                0.005,
                dark,
            )
        curves(
            "Anillo de parrilla",
            [
                [
                    (
                        cx + cos(i * pi / 16) * sz * 1.13,
                        cy + sin(i * pi / 16) * sz * 1.13,
                        0.948,
                    )
                    for i in range(32)
                ]
            ],
            dark,
            0.004,
            True,
        )


def kitchen_oven(x):
    box("Carcasa del horno", (x, -0.30, 0.492), (0.60, 0.54, 0.79), dark, 0.006)
    box("Cerco horno blanco", (x, -0.594, 0.482), (0.590, 0.038, 0.727), white, 0.005)
    box(
        "Vidrio de puerta del horno",
        (x, -0.615, 0.442),
        (0.516, 0.012, 0.381),
        gloss,
        0.009,
    )
    box("Alma de cristal", (x, -0.622, 0.450), (0.445, 0.003, 0.278), gloss, 0.006)
    for cx in [-0.215, -0.110, 0.110, 0.215]:
        turned(
            "Mando del horno",
            (x + cx, -0.619, 0.791),
            [(0, 0.025), (0.021, 0.022)],
            edgewhite,
            24,
            (pi / 2, 0, 0),
        )
    box("Reloj del horno", (x, -0.619, 0.794), (0.083, 0.006, 0.034), dark, 0.004)
    pull(x, 0.696, -0.624, 0.425)


def dish_stack(x, y, z, scale=1, count=4):
    for i in range(count):
        turned(
            "Platos en balda",
            (x, y, z + i * 0.012 * scale),
            [
                (0, 0.061 * scale),
                (0.003, 0.084 * scale),
                (0.009, 0.101 * scale),
                (0.014, 0.104 * scale),
                (0.012, 0.096 * scale),
                (0.007, 0.062 * scale),
            ],
            ceramic,
            28,
        )


def glass_upper(c, w, z0, z1, two_levels=True, vertical=False):
    depth = 0.345
    front = -depth - 0.010
    carcass(c, w, z0, z1, depth)
    levels = 2 if two_levels else 1
    box(
        "Fondo tenue de vitrina",
        (c, -0.022, (z0 + z1) / 2),
        (w - 0.035, 0.013, z1 - z0 - 0.035),
        shell,
        0.002,
    )
    if vertical:
        for zz in [z0 + 0.29, z0 + 0.56]:
            box(
                "Balda de vitrina de loza",
                (c, -0.158, zz),
                (w - 0.027, 0.291, 0.018),
                edgewhite,
                0.003,
            )
            dish_stack(c, -0.169, zz + 0.012, 0.90, 5)

    for j in range(levels):
        lo = z0 + j * (z1 - z0) / levels + 0.002
        hi = z0 + (j + 1) * (z1 - z0) / levels - 0.002
        inner = w - 0.008
        rail = 0.039
        for s in (-1, 1):
            box(
                "Montante marco blanco",
                (c + s * (inner / 2 - rail / 2), front, (lo + hi) / 2),
                (rail, 0.023, hi - lo),
                white,
                0.0028,
            )
        for zz in [lo + rail / 2, hi - rail / 2]:
            box(
                "Travesaño marco blanco",
                (c, front, zz),
                (inner - 0.076, 0.023, rail),
                white,
                0.0028,
            )
        box(
            "Paño de vidrio",
            (c, front + 0.002, (lo + hi) / 2),
            (inner - 0.064, 0.004, hi - lo - 0.060),
            clear if vertical else frost,
            0.001,
        )
        box(
            "Balda interior",
            (c, -0.170, lo + 0.012),
            (w - 0.030, 0.31, 0.021),
            shell,
            0.002,
        )
        if vertical:
            pull(
                c + (-0.112 if c < -0.18 else 0.111),
                (lo + hi) / 2,
                front - 0.013,
                0.112,
                True,
            )
        else:
            pull(c, lo + 0.023, front - 0.013, min(0.19, w * 0.42))
        for k in (-1, 1):
            if k < 0:
                dish_stack(
                    c + k * w * 0.23,
                    -0.213,
                    lo + 0.026,
                    min(1, w / 0.54),
                    5 if j == 0 else 4,
                )
            else:
                for t in range(2):
                    xx = c + w * 0.19 + (t - 0.5) * 0.084
                    turned(
                        "Taza de loza",
                        (xx, -0.172, lo + 0.029),
                        [(0, 0.030), (0.008, 0.035), (0.068, 0.040), (0.073, 0.037)],
                        ceramic,
                        24,
                    )
                    curves(
                        "Asa de la taza",
                        [
                            [
                                (
                                    xx + 0.036 + 0.019 * sin(u * pi / 9),
                                    -0.172,
                                    lo + 0.038 + u * 0.0053,
                                )
                                for u in range(10)
                            ]
                        ],
                        ceramic,
                        0.0045,
                    )


def top(c, w, d=0.617):
    box(
        "Encimera de granito pulido",
        (c, -d / 2, 0.894),
        (w - 0.001, d, 0.041),
        stone,
        0.007,
    )


def upper_plain(c, w, z0, z1):
    carcass(c, w, z0, z1, 0.345)
    box(
        "Puerta lisa de alto",
        (c, -0.354, (z0 + z1) / 2),
        (w - 0.006, 0.022, z1 - z0 - 0.006),
        white,
        0.0035,
    )
    pull(c, z0 + 0.05, -0.367, min(0.17, w * 0.47))


def dishwasher(c, w):
    box(
        "Lavavajillas integrado",
        (c, -0.299, 0.448),
        (w - 0.006, 0.578, 0.858),
        shell,
        0.008,
    )
    box(
        "Hoja blanca de lavavajillas",
        (c, -0.601, 0.473),
        (w - 0.009, 0.027, 0.79),
        white,
        0.005,
    )
    box(
        "Panel superior lavavajillas",
        (c, -0.619, 0.814),
        (w - 0.017, 0.017, 0.087),
        edgewhite,
        0.005,
    )
    box(
        "Hueco de tirador lavavajillas",
        (c, -0.633, 0.819),
        (0.173, 0.009, 0.025),
        dark,
        0.007,
    )
    for j in range(3):
        turned(
            "Pulsador de lavavajillas",
            (c + 0.109 + j * 0.026, -0.633, 0.831),
            [(0, 0.006), (0.003, 0.006)],
            inox,
            12,
            (pi / 2, 0, 0),
        )


def toaster(c, y):
    box("Tostadora", (c, y, 1.016), (0.223, 0.148, 0.190), ceramic, 0.029)
    for row in [-0.03, 0.03]:
        box(
            "Ranura de tostadora",
            (c, y + row, 1.113),
            (0.160, 0.014, 0.006),
            dark,
            0.005,
        )


# Lamas del armario de servicio junto al acceso desde el salón.
with frame(-X, -1.92, 0, pi / 2):
    for s in (-1, 1):
        cx = s * 0.238
        box(
            "Puerta del armario louver",
            (cx, -0.199, 1.16),
            (0.466, 0.031, 2.28),
            honey["z"],
            0.008,
        )
        for yy in [-1, 1]:
            box(
                "Larguero de lamas",
                (cx + yy * 0.211, -0.220, 1.16),
                (0.036, 0.024, 2.25),
                honey["z"],
                0.003,
            )
        for j in range(39):
            box(
                "Lama de armario de paso",
                (cx, -0.226, 0.39 + j * 0.048),
                (0.389, 0.028, 0.022),
                honey["x"],
                0.002,
                rot=(0.32, 0, 0),
            )
        pull(cx - s * 0.153, 1.01, -0.231, 0.095, True)
# Frente de cocción y frigorífico americano. La placa queda sobre el horno.
with frame(-X, 0, 0, pi / 2):
    fr = -0.973
    fw = 0.897
    box("Cuerpo frigorífico", (fr, -0.312, 0.94), (fw, 0.637, 1.866), inox, 0.021)
    for dx, w in [(-0.241, 0.398), (0.202, 0.467)]:
        box(
            "Puerta inox frigorífico",
            (fr + dx, -0.646, 0.944),
            (w, 0.066, 1.826),
            inox,
            0.019,
        )
    box(
        "Junta central frigorífico",
        (fr - 0.018, -0.671, 0.95),
        (0.014, 0.022, 1.80),
        dark,
        0.004,
    )
    for xx in [fr - 0.068, fr + 0.035]:
        rod(
            "Tirador vertical de frigorífico",
            (xx, -0.705, 0.58),
            (xx, -0.705, 1.43),
            0.010,
            0.010,
            chrome,
        )
        for zz in [0.60, 1.41]:
            rod(
                "Anclaje de tirador",
                (xx, -0.675, zz),
                (xx, -0.706, zz),
                0.007,
                0.007,
                chrome,
            )
    carcass(fr, fw, 1.906, 2.412, 0.633)
    box(
        "Armario alto sobre frigorífico",
        (fr, -0.643, 2.157),
        (fw - 0.008, 0.021, 0.496),
        white,
        0.004,
    )
    pull(fr, 1.957, -0.654, 0.20)
    box(
        "Cornisa sobre frigorífico",
        (fr, -0.319, 2.448),
        (fw + 0.012, 0.643, 0.065),
        white,
        0.004,
    )
    box(
        "Copete de granito de cocción",
        (0.97, -0.016, 0.944),
        (2.98, 0.030, 0.073),
        stone,
        0.003,
    )
    # Anchos de la modulación estimados de la foto. La suma cierra en la esquina.
    for a, b, kind in [
        (-0.518, 0.195, "drawer"),
        (0.809, 1.239, "drawer"),
        (1.239, 1.845, "corner"),
    ]:
        base((a + b) / 2, b - a, kind)
    for a, b in [(-0.518, 0.195), (0.195, 0.809)]:
        top((a + b) / 2, b - a)
    kitchen_oven(0.502)
    blackhob(0.502)
    glass_upper(-0.159, 0.711, 1.48, 2.408)
    upper_plain(0.502, 0.602, 1.739, 2.408)
    hood_vertices = []
    for z, hw, front, back in [
        (1.638, 0.299, -0.400, -0.045),
        (1.750, 0.263, -0.253, -0.048),
    ]:
        hood_vertices.extend(
            [
                (0.502 - hw, front, z),
                (0.502 + hw, front, z),
                (0.502 + hw, back, z),
                (0.502 - hw, back, z),
            ]
        )
    bevel(
        mesh(
            "Campana · cuerpo inclinado",
            hood_vertices,
            [
                (3, 2, 1, 0),
                (4, 5, 6, 7),
                (0, 1, 5, 4),
                (1, 2, 6, 5),
                (2, 3, 7, 6),
                (3, 0, 4, 7),
            ],
            edgewhite,
        ),
        0.012,
        4,
    )
    box(
        "Campana · ala telescópica",
        (0.502, -0.291, 1.633),
        (0.625, 0.482, 0.047),
        inox,
        0.012,
    )
    for s in (-1, 1):
        box(
            "Filtro de campana",
            (0.502 + s * 0.142, -0.276, 1.607),
            (0.243, 0.252, 0.007),
            inox,
            0.004,
        )
    glass_upper(1.208, 0.795, 1.48, 2.408)
    upper_plain(1.738, 0.253, 1.48, 2.408)
    box(
        "Ajuste contra techo",
        (0.237, -0.172, 2.447),
        (3.36, 0.346, 0.068),
        white,
        0.005,
    )
    toaster(-0.331, -0.25)
    for c in [-0.17, -0.017]:
        turned(
            "Tarro de cocina",
            (c, -0.123, 0.915),
            [(0, 0.051), (0.010, 0.060), (0.102, 0.060), (0.109, 0.052)],
            ceramic,
            28,
        )
        turned(
            "Tapa de haya",
            (c, -0.123, 1.025),
            [(0, 0.058), (0.012, 0.058)],
            honey["x"],
            28,
        )


# La foto de inspección p. 38, imagen 178, y la confirmación de los propietarios
# fijan el fregadero en el encuentro. +X va al lavavajillas; −Y, a la placa.
def slab(name, outline, bottom, top, material):
    count = len(outline)
    verts = [(x, y, z) for z in (bottom, top) for x, y in outline]
    faces = [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
    faces.extend(
        (i, (i + 1) % count, (i + 1) % count + count, i + count) for i in range(count)
    )
    return mesh(name, verts, faces, material)


with frame(-X, Y):
    # La caja de esquina comunica las dos hojas a 90° bajo la cubeta.
    corner_base = [
        (0.01, -0.01),
        (0.01, 1.239 - Y),
        (0.59, 1.239 - Y),
        (0.59, -0.59),
        (X - 0.578, -0.59),
        (X - 0.578, -0.01),
    ]
    slab("Suelo de caja de esquina", corner_base, 0.109, 0.127, white)
    counter = [
        (0.0, 0.0),
        (0.0, 0.809 - Y),
        (0.617, 0.809 - Y),
        (0.617, -0.620),
        (X + 0.028, -0.620),
        (X + 0.028, 0.0),
    ]
    # La concavidad del fregadero sigue el canto interior de la L. El ala llega
    # hasta la junta con el lavavajillas. Las dimensiones se estiman de las fotos.
    porcelain = [
        (0.068, -0.076),
        (0.068, -0.870),
        (0.082, -0.894),
        (0.533, -0.894),
        (0.555, -0.872),
        (0.555, -0.557),
        (0.570, -0.541),
        (1.005, -0.541),
        (1.025, -0.520),
        (1.025, -0.094),
        (1.004, -0.076),
    ]
    bowl_x, bowl_y = 0.313, -0.644
    opening = [
        (bowl_x + x, bowl_y + y) for x, y, _ in rounded_loop(0.425, 0.402, 0.063, 0.0)
    ]
    cutter = slab("Hueco de la cubeta de esquina", opening, 0.736, 1.02, None)
    cutter.hide_render = True
    cutter.display_type = "WIRE"
    for surface, radius in [
        (slab("Encimera continua en L", counter, 0.8735, 0.9145, stone), 0.005),
        (
            slab(
                "Fregadero de esquina con escurridor", porcelain, 0.9146, 0.926, ceramic
            ),
            0.003,
        ),
    ]:
        cut = surface.modifiers.new("Vaciado de la cubeta", "BOOLEAN")
        cut.operation = "DIFFERENCE"
        cut.object = cutter
        bevel(surface, radius)

    # La boca, las paredes redondeadas y el fondo forman una sola superficie.
    profile = [
        (0.431, 0.408, 0.064, 0.926),
        (0.422, 0.399, 0.062, 0.922),
        (0.414, 0.391, 0.060, 0.911),
        (0.361, 0.324, 0.053, 0.778),
        (0.339, 0.301, 0.052, 0.766),
        (0.309, 0.275, 0.048, 0.761),
    ]
    rings = [rounded_loop(*section) for section in profile]
    n = len(rings[0])
    faces = [
        (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
        for j in range(len(rings) - 1)
        for i in range(n)
    ]
    faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    mesh(
        "Cubeta en el brazo de cocción",
        [point for ring in rings for point in ring],
        faces,
        ceramic,
        loc=(bowl_x, bowl_y, 0),
        smooth=True,
    )
    turned(
        "Rejilla de desagüe",
        (bowl_x, bowl_y, 0.762),
        [(0, 0.031), (0.002, 0.031)],
        inox,
        32,
    )
    for i in range(7):
        a = i * 2 * pi / 7
        turned(
            "Orificio del desagüe",
            (bowl_x + 0.019 * cos(a), bowl_y + 0.019 * sin(a), 0.7642),
            [(0, 0.0035), (0.0004, 0.0035)],
            dark,
            12,
        )
    # Nervaduras orientadas hacia la cubeta en el ala bajo la ventana.
    for i in range(7):
        y = -0.159 - i * 0.048
        curves(
            "Escurridor de loza",
            [
                [
                    (0.573, y, 0.926),
                    (0.587, y, 0.928),
                    (0.949, y, 0.930),
                    (0.968, y, 0.926),
                ]
            ],
            ceramic,
            0.003,
        )
    # El monomando arranca en la unión de los brazos, a la izquierda de la
    # jamba de la ventana, y vierte hacia la cubeta del lado de la placa.
    tap_x, tap_y = 0.290, -0.319
    turned(
        "Base de grifo",
        (tap_x, tap_y, 0.926),
        [(0, 0.032), (0.005, 0.033), (0.012, 0.025), (0.074, 0.020)],
        chrome,
        36,
    )
    spout = [(tap_x, tap_y, 0.977), (tap_x, tap_y, 1.078)]
    for i in range(17):
        angle = pi * i / 16
        spout.append(
            (tap_x, tap_y - 0.105 + 0.105 * cos(angle), 1.084 + 0.088 * sin(angle))
        )
    spout.append((tap_x, tap_y - 0.21, 1.058))
    curves("Caño sobre el fregadero de esquina", [spout], chrome, 0.012)
    rod(
        "Monomando de esquina",
        (tap_x + 0.013, tap_y, 0.980),
        (tap_x + 0.090, tap_y, 1.004),
        0.012,
        0.008,
        chrome,
    )

# Lavavajillas y testero entre el fregadero de esquina y la puerta exterior.
with frame(0, Y):
    box(
        "Copete bajo ventana",
        (-0.645, -0.016, 0.945),
        (1.90, 0.03, 0.075),
        stone,
        0.003,
    )
    start, end = -X + 0.59, -0.578
    base((start + end) / 2, end - start, "corner")
    dishwasher(-0.277, 0.595)
    for z in [0.117, 0.399, 0.686, 0.873]:
        box(
            "Baldas abiertas en testero",
            (0.189, -0.263, z),
            (0.338, 0.524, 0.029),
            white,
            0.045,
        )
    box(
        "Testero curvo de encimera",
        (0.191, -0.273, 0.894),
        (0.343, 0.541, 0.041),
        stone,
        0.045,
    )
    for k in range(3):
        dish_stack(0.156, -0.31, 0.139 + k * 0.274, 0.67, 3)
    potx, poty = 0.112, -0.16
    turned(
        "Bote de utensilios",
        (potx, poty, 0.916),
        [(0, 0.047), (0.141, 0.056), (0.150, 0.054)],
        inox,
        28,
    )
    for i in range(5):
        cx = potx + (i - 2) * 0.020
        rod(
            "Mango de utensilio",
            (potx + (i - 2) * 0.009, poty, 0.98),
            (cx, poty - 0.023, 1.18 + (i % 2) * 0.035),
            0.009,
            0.013,
            honey["z"] if i % 2 else chrome,
        )
# Frente de lavado y vitrina según page-38-image180. La columna queda fuera
# del arco nominal de la puerta exterior: comprobar bisagras y cotas en obra.
with frame(X, 0, 0, -pi / 2):
    lx = -1.411
    lw = 0.615
    carcass(lx, lw, 0.025, 2.415, 0.627)
    for z in [0.449, 1.304]:
        box(
            "Columna de lavado · aparato",
            (lx, -0.319, z),
            (lw - 0.034, 0.604, 0.836),
            white,
            0.016,
        )
        box(
            "Columna de lavado · mandos",
            (lx, -0.628, z + 0.292),
            (lw - 0.045, 0.026, 0.186),
            white,
            0.005,
        )
        box(
            "Display de lavado",
            (lx - 0.101, -0.646, z + 0.318),
            (0.149, 0.007, 0.029),
            dark,
            0.003,
        )
        turned(
            "Selector circular",
            (lx + 0.176, -0.649, z + 0.304),
            [(0, 0.031), (0.016, 0.03)],
            edgewhite,
            28,
            (pi / 2, 0, 0),
        )
        if z < 0.5:
            turned(
                "Puerta de lavadora",
                (lx, -0.638, z - 0.032),
                [(0, 0.211), (0.028, 0.218), (0.049, 0.186), (0.051, 0.174)],
                edgewhite,
                52,
                (pi / 2, 0, 0),
            )
            turned(
                "Cristal de lavadora",
                (lx, -0.688, z - 0.032),
                [(0, 0.167), (0.012, 0.161)],
                gloss,
                48,
                (pi / 2, 0, 0),
            )
        else:
            box(
                "Puerta robusta de secadora",
                (lx, -0.627, z - 0.090),
                (0.546, 0.025, 0.486),
                white,
                0.035,
            )
            box(
                "Tirador de secadora",
                (lx - 0.139, -0.651, z + 0.082),
                (0.122, 0.015, 0.022),
                edgewhite,
                0.007,
            )
    upper_plain(lx, lw, 1.739, 2.413)
    for a, b in [(-1.098, -0.50), (-0.5, 0.124)]:
        base((a + b) / 2, b - a)
    top(-0.485, 1.228)
    box(
        "Copete de la vitrina",
        (-0.485, -0.015, 0.944),
        (1.228, 0.029, 0.074),
        stone,
        0.003,
    )
    for cc in [-0.902, -0.572]:
        glass_upper(cc, 0.321, 1.51, 2.403, False, True)
    upper_plain(-0.205, 0.395, 1.51, 2.403)
    for z in [1.525, 1.912, 2.384]:
        box(
            "Estante lateral de vitrina",
            (0.091, -0.147, z),
            (0.188, 0.294, 0.034),
            white,
            0.027,
        )
    box(
        "Cornisa de vitrina",
        (-0.77, -0.183, 2.442),
        (1.942, 0.405, 0.059),
        white,
        0.008,
    )
    # Microondas de sobremesa con puerta y tirador.
    box(
        "Microondas · esmalte",
        (-0.360, -0.255, 1.065),
        (0.430, 0.349, 0.294),
        white,
        0.017,
    )
    box(
        "Microondas · cristal",
        (-0.390, -0.437, 1.058),
        (0.310, 0.013, 0.192),
        gloss,
        0.008,
    )
    box(
        "Microondas · tirador",
        (-0.196, -0.452, 1.059),
        (0.014, 0.018, 0.141),
        inox,
        0.005,
    )
    for zz in [1.034, 1.119]:
        turned(
            "Selector de microondas",
            (-0.176, -0.444, zz),
            [(0, 0.014), (0.009, 0.014)],
            inox,
            16,
            (pi / 2, 0, 0),
        )
# Planta aromática en el extremo de la vitrina, al igual que en la visita.
green = mat("Hierbas aromáticas", "365333", "778650", rough=0.56)
with frame(X - 0.202, -0.072, 2.404):
    turned(
        "Maceta", (0, 0, 0), [(0, 0.047), (0.071, 0.058), (0.080, 0.058)], ceramic, 28
    )
    vs = []
    fs = []
    for i in range(43):
        az = rng.random() * 2 * pi
        length = rng.uniform(0.035, 0.075)
        r = rng.uniform(0.011, 0.058)
        z = rng.uniform(0.084, 0.151)
        v = Vector((r * cos(az), r * sin(az), z))
        tip = v + Vector(
            (length * cos(az), length * sin(az), rng.uniform(0.012, 0.040))
        )
        side = Vector((-0.012 * sin(az), 0.012 * cos(az), 0.004))
        j = len(vs)
        vs.extend((v, (v + tip) * 0.5 + side, tip, (v + tip) * 0.5 - side))
        fs.append((j, j + 1, j + 2, j + 3))
    mesh("Follaje de hierbas", vs, fs, green, smooth=True)


# Mesa/península desmontable. En la foto es un vuelo de granito con patas
# metálicas y sillas bajas en el lado de acceso, unido al frente de la vitrina.
def breakfast_chair(x, y):
    with frame(x, y, 0, pi):
        for s in (-1, 1):
            rod(
                "Silla · pata delantera",
                (s * 0.183, -0.190, 0.013),
                (s * 0.164, -0.145, 0.442),
                0.012,
                0.013,
                chrome,
            )
            rod(
                "Silla · pata trasera",
                (s * 0.184, 0.193, 0.013),
                (s * 0.164, 0.148, 0.448),
                0.012,
                0.013,
                chrome,
            )
            rod(
                "Silla · respaldo tubular",
                (s * 0.167, 0.145, 0.400),
                (s * 0.203, 0.195, 0.774),
                0.012,
                0.013,
                chrome,
            )
            rod(
                "Silla · travesaño lateral",
                (s * 0.166, -0.146, 0.398),
                (s * 0.166, 0.147, 0.398),
                0.012,
                0.013,
                chrome,
            )
        cloth_form(
            "Silla · asiento",
            (0, -0.013, 0.448),
            (0.408, 0.370, 0.058),
            chaircloth,
            shape=(0.35, 0.31),
        )
        for zz, hh in [(0.722, 0.092), (0.766, 0.033)]:
            vs = []
            fs = []
            for j in range(25):
                xx = (j / 24 - 0.5) * 0.436
                cy = 0.178 + 0.056 * (1 - (xx / 0.218) ** 2)
                vs.extend(
                    [
                        (xx, cy - 0.012, zz - hh / 2),
                        (xx, cy + 0.014, zz - hh / 2),
                        (xx, cy + 0.014, zz + hh / 2),
                        (xx, cy - 0.012, zz + hh / 2),
                    ]
                )
            for j in range(24):
                for i in range(4):
                    fs.append(
                        (
                            j * 4 + i,
                            j * 4 + (i + 1) % 4,
                            (j + 1) * 4 + (i + 1) % 4,
                            (j + 1) * 4 + i,
                        )
                    )
            fs.extend([(3, 2, 1, 0), (96, 97, 98, 99)])
            bevel(mesh("Silla · respaldo de haya arqueada", vs, fs, honey["x"]), 0.003)


if not args.sin_mesa:
    with frame(0, 0):
        shape = [
            (-0.220, 0.15),
            (-0.135, 0.038),
            (0.971, 0.038),
            (1.003, 0.060),
            (1.003, 0.597),
            (0.978, 0.628),
            (-0.153, 0.628),
            (-0.220, 0.537),
        ]
        vs = [(x, y, z) for z in [0.749, 0.783] for x, y in shape]
        n = len(shape)
        fs = [tuple(reversed(range(n))), tuple(range(n, n * 2))] + [
            (j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)
        ]
        bevel(mesh("Mesa · vuelo removible de granito", vs, fs, stone), 0.009, 4)
        for yy in [0.147, 0.51]:
            rod(
                "Mesa · pata de acero",
                (-0.118, yy, 0.010),
                (-0.118, yy, 0.75),
                0.017,
                0.019,
                chrome,
            )
            turned(
                "Mesa · pie regulable",
                (-0.118, yy, 0.003),
                [(0, 0.022), (0.010, 0.020)],
                dark,
                20,
            )
        box(
            "Mesa · apoyo sobre lateral fijo",
            (0.983, 0.341, 0.714),
            (0.065, 0.467, 0.068),
            inox,
            0.006,
        )
        for xx in [0.039, 0.586]:
            breakfast_chair(xx, -0.207)


def verify_corner_sink():
    """Comprueba relaciones observadas en la inspección, pág. 38, imágenes 178 y 179."""
    bpy.context.view_layer.update()

    def bounds(name):
        obj = sc.objects[name]
        corners = [obj.matrix_world @ Vector(vertex) for vertex in obj.bound_box]
        return (
            min(p.x for p in corners),
            max(p.x for p in corners),
            min(p.y for p in corners),
            max(p.y for p in corners),
        )

    basin_left, basin_right, basin_near, basin_far = bounds(
        "Cubeta en el brazo de cocción"
    )
    _, oven_front, _, _ = bounds("Cerco horno blanco")
    dishwasher_left, _, dishwasher_front, _ = bounds("Hoja blanca de lavavajillas")
    if basin_right >= oven_front or not basin_near < dishwasher_front < basin_far:
        raise ValueError(
            "La cubeta debe quedar en el brazo de cocción, en el encuentro con el frente de ventana."
        )

    _, wing_end, _, _ = bounds("Fregadero de esquina con escurridor")
    rib_left, rib_right, rib_near, _ = bounds("Escurridor de loza")
    if not (
        basin_right < rib_left < rib_right <= wing_end < dishwasher_left
        and rib_near > dishwasher_front
    ):
        raise ValueError(
            "El escurridor debe girar bajo la ventana y terminar antes del lavavajillas."
        )

    jamb_left = min(
        bounds(obj.name)[0]
        for obj in sc.objects
        if obj.name.startswith("Cerco de madera ventana")
    )
    _, tap_right, tap_near, _ = bounds("Base de grifo")
    spout = sc.objects["Caño sobre el fregadero de esquina"]
    outlet = spout.matrix_world @ spout.data.splines[0].points[-1].co.xyz
    if not (
        tap_right < jamb_left
        and tap_near > dishwasher_front
        and basin_left < outlet.x < basin_right
        and basin_near < outlet.y < basin_far
    ):
        raise ValueError(
            "El grifo debe arrancar en la esquina y descargar dentro de la cubeta."
        )


verify_corner_sink()
if args.check_layout:
    print(
        "Fregadero verificado contra la inspección: cubeta en esquina, escurridor hacia el lavavajillas y caño sobre la cubeta."
    )
    sys.exit(0)

# Iluminación diurna de la terraza, empotrados y luz doméstica de la campana.
ring = mat("Aro de empotrado", "dadad1", rough=0.38)
luminous = mat("Difusor de luz", "fff1d8", rough=0.40, emission=2.6)
for xx, yy in [
    (-0.60, -1.80),
    (-0.48, -0.63),
    (0.61, 0.10),
    (-0.50, 0.97),
    (0.58, 1.87),
]:
    turned(
        "Downlight",
        (xx, yy, H - 0.012),
        [(0, 0.048), (0.004, 0.054), (0.009, 0.058)],
        ring,
        34,
    )
    turned(
        "Difusor LED", (xx, yy, H - 0.015), [(0, 0.036), (0.004, 0.040)], luminous, 34
    )
    area(
        "Luz de techo",
        (xx, yy, H - 0.022),
        (xx, yy, 0),
        7,
        0.084,
        0.084,
        (1, 0.89, 0.73),
    )
area(
    "Luz natural ventana",
    (-0.58, 2.38, 1.73),
    (-0.43, -0.20, 1),
    66,
    1.30,
    1.02,
    (1, 0.96, 0.89),
)
area(
    "Luz natural puerta",
    (0.84, 2.39, 1.32),
    (0.11, -1.01, 1.03),
    48,
    0.63,
    1.44,
    (1, 0.97, 0.94),
)
area(
    "Rebote cálido de estancia",
    (0.05, 0.46, 2.54),
    (-0.12, 0.47, 0.12),
    54,
    2.4,
    2.68,
    (1, 0.93, 0.84),
)
area(
    "Luz del pasillo",
    (2.75, -0.72, 2.48),
    (2.6, -0.63, 0),
    27,
    0.88,
    1.31,
    (1, 0.88, 0.72),
)
area(
    "Luz del salón entreabierto",
    (-0.35, -3.95, 2.49),
    (-0.59, -4.13, 0.45),
    48,
    1.95,
    2.06,
    (1, 0.91, 0.80),
)
area(
    "Luz bajo la vitrina",
    (1.37, 0.46, 1.493),
    (1.32, 0.46, 0.88),
    5,
    0.27,
    1.01,
    (1, 0.87, 0.70),
)
sun = bpy.data.lights.new("Sol filtrado por la terraza", "SUN")
sun.energy = 2.1
sun.angle = 0.12
sun.color = (1, 0.94, 0.81)
so = bpy.data.objects.new("Sol de la terraza", sun)
sc.collection.objects.link(so)
so.rotation_euler = Vector((0.21, -1, -0.60)).to_track_quat("-Z", "Y").to_euler()
world = bpy.data.worlds.new("Cielo")
world.use_nodes = True
back = world.node_tree.nodes.get("Background")
back.inputs["Color"].default_value = color("e4edff")
back.inputs["Strength"].default_value = 0.73
sc.world = world
sc.render.engine = "CYCLES"
sc.cycles.samples = args.samples
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 9
sc.cycles.diffuse_bounces = 5
sc.cycles.glossy_bounces = 4
sc.cycles.transmission_bounces = 5
sc.cycles.transparent_max_bounces = 8
sc.cycles.adaptive_threshold = 0.033 if args.samples >= 32 else 0.074
if args.fotografico:
    sc.cycles.max_bounces = 12
    sc.cycles.glossy_bounces = 6
    sc.cycles.transmission_bounces = 8
    sc.cycles.diffuse_bounces = 7
    sc.cycles.adaptive_threshold = 0.026
    for light in bpy.data.lights:
        if light.name.startswith("Rebote cálido de estancia"):
            light.energy *= 0.47
        if light.name.startswith("Luz natural ventana"):
            light.energy *= 1.33
        if light.name.startswith("Luz natural puerta"):
            light.energy *= 1.20
    sun.angle = 0.095
    sun.energy = 2.36
if not args.cpu:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
        try:
            prefs.compute_device_type = kind
            prefs.refresh_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == kind
                sc.cycles.device = "GPU"
                break
        except (RuntimeError, TypeError):
            continue
cd = bpy.data.cameras.new("Cámara métrica")
cam = bpy.data.objects.new("Cámara métrica", cd)
sc.collection.objects.link(cam)
sc.camera = cam
cd.clip_start = 0.025
cd.clip_end = 90
if args.view == "pano":
    cd.type = "PANO"
    cd.panorama_type = "EQUIRECTANGULAR"
    cam.location = (-0.04, -0.74, 1.55)
    cam.rotation_euler = (pi / 2, 0, 0)
    height = args.width // 2
elif args.view == "planta":
    bpy.context.view_layer.update()
    for o in sc.objects:
        if o.name.startswith(
            (
                "Techo continuo",
                "Dintel de obra",
                "Dintel de carpintería",
                "Downlight",
                "Difusor LED",
                "Revestimiento TA030",
                "Salón contiguo · techo",
                "Pasillo · techo",
            )
        ):
            o.hide_render = True
        # La planta de mobiliario omite los altos suspendidos para que la
        # placa y la encimera se puedan leer desde arriba.
        if o.type in {"MESH", "CURVE"}:
            bottom = min((o.matrix_world @ Vector(vertex)).z for vertex in o.bound_box)
            if bottom > 1.35:
                o.hide_render = True
    cd.type = "ORTHO"
    cd.ortho_scale = 5.75
    cam.location = (0, 0.0, 8)
    cam.rotation_euler = (0, 0, 0)
    area("Luz de planta", (-2, -2, 7), (0, 0, 0), 350, 5, 5, (1, 0.97, 0.92))
    height = round(args.width * 1.38)
else:
    poses = {
        "acceso": ((-0.39, -2.26, 1.55), (-0.23, 1.31, 1.22)),
        "inverso": ((0.44, 2.02, 1.55), (-0.05, -1.30, 1.24)),
        "fregadero": ((-0.09, 0.60, 1.55), (-1.145, 1.99, 0.964)),
    }
    pos, target = poses[args.view]
    cam.location = pos
    cam.rotation_euler = (
        (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    )
    cd.lens = 39 if args.view == "fregadero" else 24
    cd.sensor_width = 36
    cd.sensor_fit = "HORIZONTAL"
    height = round(args.width * 2 / 3)
sc.render.resolution_x = args.width
sc.render.resolution_y = height
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = -0.56
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 94
args.output.parent.mkdir(exist_ok=True, parents=True)
sc.render.filepath = str(args.output.resolve())
print(
    f"Escena {args.view}, {len(sc.objects)} objetos, {args.width} × {height}",
    flush=True,
)
bpy.ops.render.render(write_still=True)
if args.view == "pano":
    raw = args.output.read_bytes()
    if raw[:2] != b"\xff\xd8":
        raise ValueError("Se esperaba un JPEG")
    width = args.width
    xml = (
        f'<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/" GPano:ProjectionType="equirectangular" GPano:UsePanoramaViewer="True" GPano:FullPanoWidthPixels="{width}" GPano:FullPanoHeightPixels="{height}" GPano:CroppedAreaImageWidthPixels="{width}" GPano:CroppedAreaImageHeightPixels="{height}" GPano:CroppedAreaLeftPixels="0" GPano:CroppedAreaTopPixels="0"/></rdf:RDF></x:xmpmeta>'
    ).encode()
    payload = b"http://ns.adobe.com/xap/1.0/\0" + xml
    args.output.write_bytes(
        raw[:2] + b"\xff\xe1" + struct.pack(">H", len(payload) + 2) + payload + raw[2:]
    )
