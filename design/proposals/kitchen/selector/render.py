"""Bake catalogue JPEGs. Every finished view shares a top and a bottom scan."""
from base64 import b64decode, b64encode
from io import BytesIO
import json
from concurrent.futures import ThreadPoolExecutor
from itertools import product
from pathlib import Path

from layouts import floor_coordinates, floor_light, hex_floors, square_floors, wall_layouts

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
STUDIES = HERE.parent / "terra-pared-y-suelo"
MASTER = STUDIES / "damero-pared-1a.png"
RED_STUDY = STUDIES / "damero-pared-rojiza.png"
PALETTE = HERE.parents[3] / "materials/terra/paleta-colores.png"
SOLIDS = ("2B", "T2", "10B", "9A", "7A", "6B", "1A", "8B", "T3", "3B", "T1")
FLOW = ("2BF", "6BF", "9AF", "7AF", "1AF", "3BF", "T1F")
TILES = SOLIDS + FLOW
CABINETS = ("blanco", "calido", "bicolor")
WOODS = ("miel", "claro", "nogal", "blanca")
OUTPUT = HERE / "catalogo"
SIZE = (1088, 816)
# The wall ends above this line and the checkerboard starts below it.
SPLIT = 576
SOURCE_SPLIT = 768
# The white window detail is registered to (930, 180, 1448, 610) on the master.
# Render this finish at 1.5x the master so the mouldings retain their detail.
DETAIL_SIZE = (2172, 1629)
DETAIL_SPLIT = 1152
WINDOW_DETAIL = HERE / "detalles/ventana-blanco-liso.webp"
GLASS_DETAIL = HERE / "detalles/cristal-transparente.webp"
# The glass cutout covers this rectangle on the 1448 x 1086 master.
GLASS_BOX = (194, 40, 968, 535)


def polygon_mask(size, regions):
    mask = Image.new("L", size)
    draw = ImageDraw.Draw(mask)
    for outline, value in regions:
        draw.polygon(outline, fill=value)
    return np.asarray(mask.filter(ImageFilter.GaussianBlur(0.7)), dtype="float32") / 255


def ramp(value, low, high):
    return np.clip((value - low) / (high - low), 0, 1)


def region(rgb, replacement, weight):
    return (replacement - rgb) * weight[:, :, None]


def cooking_floor_mask(size):
    return polygon_mask(size, [
        ([(518,1085),(913,816),(998,851),(1003,865),(1173,953),
          (1197,964),(1203,963),(1223,891),(1230,908),(1304,923),
          (1323,911),(1338,910),(1447,953),(1447,1085)],255),
        ([(987,1085),(1037,1009),(1050,999),(1112,999),(1222,1004),
          (1244,1013),(1253,1007),(1295,1022),(1304,1009),(1329,1009),
          (1447,1055),(1447,1085)],0),
        ([(1222,997),(1228,939),(1235,931),(1244,931),(1447,1021),
          (1447,1052),(1327,1009),(1301,1009),(1287,1023)],0),
    ])


def cooking_wall_mask(original, size):
    red_study = np.asarray(Image.open(RED_STUDY).convert("RGB"), dtype="float32")
    r, g, b = original.transpose(2, 0, 1)
    red, green, _ = red_study.transpose(2, 0, 1)
    # The red-wall study identifies exposed ceramic around the fittings. The
    # outline clips its mask to the wall; luminance retains the pale grout.
    wall_outline = polygon_mask(size, [
        ([(271,523),(547,499),(551,461),(677,458),(680,487),(735,490),
          (947,474),(951,274),(869,254),(1447,130),(1447,271),(1391,637),
          (876,559),(303,689)],255),
        ([(951,273),(1369,199),(1342,558),(1310,572),(951,537)],0),
    ])
    return (wall_outline * ramp((red-green)-(r-g), 7, 32)
            * (1-ramp(r-b, 68, 92)) * (1-ramp(b, 132, 190)))


def prepare_layers(samples):
    photo = Image.open(MASTER).convert("RGB")
    original = np.asarray(photo, dtype="float32")
    r, g, b = original.transpose(2, 0, 1)
    wall = cooking_wall_mask(original, photo.size)
    # Use the measured 7A photograph for the red change while retaining the
    # original geometry; the ivory recipe approximates the catalogue sample.
    zero = np.zeros_like(original)
    walls = {}
    ratios = {}
    for code in SOLIDS:
        ratio = samples[code] / samples["1A"]
        if code == "7A":
            ratio = [0.91, 0.57, 0.50]
        elif code == "T2":
            ratio = [1.32, 1.49, 1.64]
        ratios[code] = ratio
        walls[code] = region(original[:SOURCE_SPLIT],
                             original[:SOURCE_SPLIT] * ratio, wall[:SOURCE_SPLIT]).astype("float32")

    wall_patterns = {"pared": walls}
    wall_patterns.update(wall_layouts(original[:SOURCE_SPLIT],wall[:SOURCE_SPLIT],ratios))

    # Two distinct floor fields: the foreground counter, chair and shelving
    # occlude the perspective grid. The small second field is behind the chair.
    floor = cooking_floor_mask(photo.size)
    # Neighbourhood exposure corrects the shadows beneath the dishwasher and
    # shelving before assigning the two tones. Intermediate edges retain grout.
    smooth_g = np.asarray(Image.fromarray(g.astype("uint8")).filter(
        ImageFilter.GaussianBlur(32)), dtype="float32")
    local_mid = np.clip(167 + (smooth_g - 167) * 0.62, 125, 178)
    light = ramp(g - local_mid, -9, 12)
    bottom = original[SOURCE_SPLIT:]
    # Calibrate display swatches against the two photographed floor colours.
    # Veined finishes use photographed TA003 pieces in the perspective of the floor.
    targets = {code: samples[code] * ([175,147,124] / samples["1A"]) for code in SOLIDS}
    targets.update({"T2": [221,197,182], "1A": [175,147,124], "7A": [161,99,75]})
    uv = floor_coordinates(bottom.shape[:2],SOURCE_SPLIT)
    targets.update(flow_textures(uv, samples))
    floors = {}
    for key, base, field in [("a", "T2", light), ("b", "1A", 1-light)]:
        weight = (floor * field)[SOURCE_SPLIT:, :, None]
        floors[key] = {code: (bottom * weight * (np.asarray(targets[code]) /
                       targets[base] - 1)).astype("float32") for code in TILES}

    lighting_study = Image.open(STUDIES / "a-hexagono-blanco-neutro.png").convert("L")
    reference_light = np.asarray(lighting_study,dtype="float32")[SOURCE_SPLIT:]
    floor_mask = floor[SOURCE_SPLIT:]
    exposure = floor_light(floor_mask,reference_light)
    floors["hexagono"] = hex_floors(bottom,floor_mask,exposure,uv,samples,PALETTE.parent)
    floors["cuadrado"] = square_floors(bottom,floor_mask,exposure,uv,targets)

    upper = polygon_mask(photo.size, [
        ([(0,0),(65,0),(210,48),(213,61),(943,273),(947,474),(735,490),
          (731,401),(551,395),(547,500),(273,526),(232,289),(0,256)],255),
        ([(238,106),(516,178),(524,339),(253,317)],0),
        ([(256,346),(525,363),(535,473),(270,493)],0),
        ([(742,235),(940,284),(939,372),(742,355)],0),
        ([(742,374),(939,386),(937,449),(762,468),(762,402),(742,400)],0),
    ])
    lower = polygon_mask(photo.size, [
        ([(339,847),(629,742),(648,980),(479,1085),(370,1085)],255),
        ([(800,674),(910,629),(1001,653),(997,850),(913,816),(800,894)],255),
        ([(1230,698),(1370,698),(1323,916),(1305,932),(1206,933)],255),
        ([(646,979),(913,805),(998,840),(998,853),(913,816),(521,1085),(482,1085)],255),
    ])
    # The materials on the open shelves and metal elements keep their original finish.
    lower[702:931,1211:1368] *= polygon_mask(photo.size, [
        ([(1224,702),(1238,702),(1217,930),(1207,931)],255),
        ([(1230,702),(1359,702),(1357,718),(1229,713)],255),
        ([(1222,785),(1347,789),(1344,797),(1222,796)],255),
        ([(1216,849),(1336,850),(1335,859),(1216,859)],255),
        ([(1206,912),(1327,913),(1322,928),(1206,929)],255),
        ([(1356,702),(1370,699),(1325,918),(1314,918)],255),
    ])[702:931,1211:1368]
    paint = (1-ramp(np.maximum(r,b)-g, 13, 30)) * ramp(np.minimum(r,b),120,205)
    cabinets = {"blanco":zero, "calido":region(original,original*[1.018,0.957,0.892],
                                               paint*np.maximum(upper,lower)),
                "bicolor":region(original,original*[0.805,0.705,0.598],paint*lower)}

    joinery = polygon_mask(photo.size, [
        ([(949,272),(1370,198),(1344,552),(1316,579),(1300,579),(949,539)],255),
        ([(973,284),(1353,212),(1337,426),(970,432)],0),
        ([(1224,570),(1242,566),(1258,576),(1264,574),(1280,581),(1267,593)],0),
        ([(1447,244),(1447,951),(1338,914)],255),
    ])
    wood = joinery * ramp(r-b,43,105) * ramp(r-g,14,54)
    luma = (0.50*r + 0.42*g + 0.08*b)[:,:,None]
    # Opaque enamel covers the grain. Use a separate coverage mask from the
    # transparent stains, and keep only broad relief and recessed shadows.
    saturation = (r - b) / np.maximum(r, 1)
    timber_color = ramp(saturation, .38, .60) * ramp(r-g, 10, 26)
    coverage = np.asarray(Image.fromarray(np.uint8(255*timber_color)).filter(
        ImageFilter.MedianFilter(3)), dtype="float32") / 255
    gray = photo.convert("L")
    relief = np.asarray(gray.filter(ImageFilter.MedianFilter(3)).filter(
        ImageFilter.GaussianBlur(1.0)), dtype="float32")
    enamel = np.interp(relief, [0,20,45,75,110,165,215,255],
                      [65,90,148,202,236,237,245,249])[:, :, None]
    white = region(original,enamel,joinery*coverage)
    woods = {"blanca":white, "miel":zero, "claro":region(original, luma*[0.95,0.80,0.65]+[62,68,69],wood),
             "nogal":region(original,luma*[0.68,0.48,0.36]+[16,13,12],wood)}
    return original, wall_patterns, floors, cabinets, woods


def flow_textures(uv, samples):
    u,v = uv
    textures = {}
    for code in FLOW:
        sheet = Image.open(PALETTE.parent / (code+"-ta003-official.webp")).convert("RGB")
        # Each product photograph contains nine tiles. Sample inside their edges,
        # varying the photographed tile at each position in the room.
        source = np.asarray(sheet)
        def axis(coord, length):
            tile, fraction = np.divmod(coord, 1)
            position = 0.074 + ((tile % 3) + 0.035 + fraction*0.93)*0.286
            return np.clip((position*length).astype(int), 0, length-1)
        texture = source[axis(v,sheet.height),axis(u,sheet.width)].astype("float32")
        mean = np.mean(source[int(sheet.height*.09):int(sheet.height*.91),
                              int(sheet.width*.09):int(sheet.width*.91)],axis=(0,1))
        textures[code] = texture * (samples[code]/mean) * ([175,147,124]/samples["1A"])
    return textures


def palette_samples():
    sheet = Image.open(PALETTE).convert("RGB")
    swatches = HERE / "muestras"
    swatches.mkdir(exist_ok=True)
    samples = {}
    for codes, y in ((SOLIDS,55),(FLOW,122)):
        for i,code in enumerate(codes):
            x = round(36 + 50.55*i)
            crop = sheet.crop((x-13,y-13,x+13,y+13))
            samples[code] = np.mean(np.asarray(crop),axis=(0,1))
            crop.resize((64,64),Image.Resampling.BICUBIC).save(swatches/(code+".webp"),quality=90)
    return samples


def jpeg_scan(pixels, top, window_detail=None, glass_layer=None):
    # A JPEG restart boundary lets all top scans share all bottom scans. Joining
    # their existing bytes gives a complete, standard JPEG without re-encoding.
    size, split = (SIZE, SPLIT) if window_detail is None else (DETAIL_SIZE, DETAIL_SPLIT)
    height = split if top else size[1]-split
    image = Image.fromarray(np.uint8(np.clip(pixels,0,255)))
    image = image.resize((size[0],height),Image.Resampling.LANCZOS)
    if top and window_detail is not None:
        image.paste(window_detail, (1395,270), window_detail.getchannel("A"))
    if glass_layer is not None:
        panes, position = glass_layer
        image.paste(panes, position, panes.getchannel("A"))
    buf = BytesIO()
    quality = 85 if window_detail is None else 91
    image.save(buf,format="JPEG",quality=quality,subsampling=2,restart_marker_rows=split//16)
    data = bytearray(buf.getvalue())
    if top:
        frame = data.index(b"\xff\xc0")
        assert b"\xff\xdd" in data and data[-2:] == b"\xff\xd9"
        data[frame+5:frame+7] = size[1].to_bytes(2,"big")
        # JPEG permits any number of FF fill bytes before a marker. Align the
        # prefix to three bytes so its base64 joins directly with any suffix.
        data[-2:] = b"\xff" * (1 + (-len(data)) % 3) + b"\xd0"
        assert len(data) % 3 == 0
    else:
        start = data.index(b"\xff\xda") + 2
        data = data[start+int.from_bytes(data[start:start+2],"big"):]
    return b64encode(data).decode("ascii")


def save_bundle(key, scans):
    # Plain scripts can be loaded on file:// as well as over HTTP.
    path = OUTPUT/(key+".js")
    text = "window.villa21Scans[" + json.dumps(key) + "]=" + json.dumps(scans,separators=(",",":")) + ";\n"
    temp = path.with_suffix(".tmp")
    temp.write_text(text)
    temp.replace(path)


def save_comparison_views():
    directory = HERE / "comparacion"
    directory.mkdir(exist_ok=True)
    examples = [
        ("actual","pared","T2","1A"),
        ("horizontal","horizontal","T2","1A"),
        ("hexagonos","pared","hexagono","T2"),
    ]
    def load_scans(name):
        text = (OUTPUT/("blanco-miel-"+name+".js")).read_text()
        return json.loads(text.split("]=",1)[1].removesuffix(";\n"))
    for name,wall,floor,color in examples:
        data = load_scans(wall)["1A"] + load_scans(floor)[color]
        (directory/(name+".jpg")).write_bytes(b64decode(data,validate=True))


def glass_layers(master_width):
    x0, y0, x1, y1 = GLASS_BOX
    layers = {}
    with Image.open(GLASS_DETAIL) as panes:
        for size, split in [(SIZE, SPLIT), (DETAIL_SIZE, DETAIL_SPLIT)]:
            sx, sy = size[0] / master_width, split / SOURCE_SPLIT
            left, top = round(x0*sx), round(y0*sy)
            shape = (round(x1*sx)-left, round(y1*sy)-top)
            layers[size] = (panes.resize(shape,Image.Resampling.LANCZOS), (left,top))
    return layers


def bake():
    OUTPUT.mkdir(exist_ok=True)
    original, wall_patterns, floors, cabinets, woods = prepare_layers(palette_samples())

    with Image.open(WINDOW_DETAIL) as detail:
        white_window = detail.convert("RGBA").resize((777,645),Image.Resampling.LANCZOS)

    glass = glass_layers(original.shape[1])

    def save_finishes(choice):
        paint, wood = choice
        window = white_window if wood == "blanca" else None
        base = (original + cabinets[paint] + woods[wood]).astype("float32")
        key = paint+"-"+wood
        top, bottom = base[:SOURCE_SPLIT], base[SOURCE_SPLIT:]
        clear = glass[DETAIL_SIZE if window is not None else SIZE]
        for pattern,walls in wall_patterns.items():
            wall_key = key+"-"+pattern
            save_bundle(wall_key,{c: jpeg_scan(top+walls[c],True,window) for c in SOLIDS})
            save_bundle(wall_key+"-transparente",{
                c: jpeg_scan(top+walls[c],True,window,clear) for c in SOLIDS})
        for shape in ("cuadrado","hexagono"):
            save_bundle(key+"-"+shape,{c: jpeg_scan(bottom+floors[shape][c],False,window) for c in TILES})
        for first in TILES:
            floor_a = bottom + floors["a"][first]
            save_bundle(key+"-"+first,{second: jpeg_scan(floor_a+floors["b"][second],False,window)
                        for second in TILES if second != first})

    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(save_finishes,product(CABINETS,WOODS)))
    save_comparison_views()
    print("Saved all wall patterns and floor layouts.")


if __name__ == "__main__":
    bake()
