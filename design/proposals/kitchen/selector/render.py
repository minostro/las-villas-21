"""Bake the Villa 21 dry-run previews from a single registered kitchen view."""
from concurrent.futures import ThreadPoolExecutor
from itertools import permutations, product
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
STUDIES = HERE.parent / "terra-pared-y-suelo"
MASTER = STUDIES / "damero-pared-1a.png"
RED_STUDY = STUDIES / "damero-pared-rojiza.png"
PALETTE = HERE.parents[3] / "materials/terra/paleta-colores.png"
TILES = ("1A", "T2", "7A")
CABINETS = ("blanco", "calido", "bicolor")
WOODS = ("miel", "claro", "nogal")
OUTPUT = HERE / "vistas"
SIZE = (1086, 815)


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


def prepare_layers():
    photo = Image.open(MASTER).convert("RGB")
    original = np.asarray(photo, dtype="float32")
    red_study = np.asarray(Image.open(RED_STUDY).convert("RGB"), dtype="float32")
    r, g, b = original.transpose(2, 0, 1)
    red, green, _ = red_study.transpose(2, 0, 1)
    # The red-wall study identifies exposed ceramic around the fittings. The
    # outline clips its mask to the wall; luminance retains the pale grout.
    wall_outline = polygon_mask(photo.size, [
        ([(271,523),(547,499),(551,461),(677,458),(680,487),(735,490),
          (947,474),(951,274),(869,254),(1447,130),(1447,271),(1391,637),
          (876,559),(303,689)],255),
        ([(951,273),(1369,199),(1342,558),(1310,572),(951,537)],0),
    ])
    wall = (wall_outline * ramp((red-green)-(r-g), 7, 32)
            * (1-ramp(r-b, 68, 92)) * (1-ramp(b, 132, 190)))
    # Use the measured 7A photograph for the red change while retaining the
    # original geometry; the ivory recipe approximates the catalogue sample.
    zero = np.zeros_like(original)
    walls = {"1A": zero, "7A": region(original, original * [0.91,0.57,0.50], wall),
             "T2": region(original, original * [1.32,1.49,1.64], wall)}

    # Two distinct floor fields: the foreground counter, chair and shelving
    # occlude the perspective grid. The small second field is behind the chair.
    floor = polygon_mask(photo.size, [
        ([(518,1085),(913,816),(998,851),(1003,865),(1173,953),
          (1197,964),(1203,963),(1223,891),(1230,908),(1304,923),
          (1323,911),(1338,910),(1447,953),(1447,1085)],255),
        ([(987,1085),(1037,1009),(1050,999),(1112,999),(1222,1004),
          (1244,1013),(1253,1007),(1295,1022),(1304,1009),(1329,1009),
          (1447,1055),(1447,1085)],0),
        ([(1222,997),(1228,939),(1235,931),(1244,931),(1447,1021),
          (1447,1052),(1327,1009),(1301,1009),(1287,1023)],0),
    ])
    # Neighbourhood exposure corrects the shadows beneath the dishwasher and
    # shelving before assigning the two tones. Intermediate edges retain grout.
    smooth_g = np.asarray(Image.fromarray(g.astype("uint8")).filter(
        ImageFilter.GaussianBlur(32)), dtype="float32")
    local_mid = np.clip(167 + (smooth_g - 167) * 0.62, 125, 178)
    light = ramp(g - local_mid, -9, 12)
    floors = {}
    exposed_rgb = {"1A": np.array([175,147,124]), "T2": np.array([221,197,182]),
                   "7A": np.array([161,99,75])}
    for first, second in permutations(TILES, 2):
        veiling = (light[:,:,None] * (exposed_rgb[first] / exposed_rgb["T2"] - 1)
                   + (1-light[:,:,None]) * (exposed_rgb[second] / exposed_rgb["1A"] - 1))
        floors[first,second] = (original * veiling * floor[:,:,None]).astype("float32")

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
    woods = {"miel":zero, "claro":region(original, luma*[0.95,0.80,0.65]+[62,68,69],wood),
             "nogal":region(original,luma*[0.68,0.48,0.36]+[16,13,12],wood)}
    return original, walls, floors, cabinets, woods


def bake():
    OUTPUT.mkdir(exist_ok=True)
    swatches = HERE / "muestras"
    swatches.mkdir(exist_ok=True)
    sheet = Image.open(PALETTE).convert("RGB")
    for code, x in [("1A",340),("7A",239),("T2",86)]:
        sheet.crop((x-13,42,x+13,68)).resize((64,64),Image.Resampling.BICUBIC).save(
            swatches / (code+".webp"),quality=90)
    original, walls, floors, cabinets, woods = prepare_layers()
    choices = list(product(TILES,permutations(TILES,2),CABINETS,WOODS))

    def save(choice):
        wall, (first,second), paint, wood = choice
        pixels = original + walls[wall] + floors[first,second] + cabinets[paint] + woods[wood]
        picture = Image.fromarray(np.uint8(np.clip(pixels,0,255))).resize(SIZE,Image.Resampling.LANCZOS)
        name = "-".join((wall,first,second,paint,wood)) + ".webp"
        picture.save(OUTPUT / name, quality=82, method=4)

    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(save,choices))
    print(f"{len(choices)} kitchen previews saved to {OUTPUT}")


if __name__ == "__main__":
    bake()
