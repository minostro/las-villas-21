"""Bake native-resolution photographs and material layers for the cooking view."""
from base64 import b64encode
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

import numpy as np
from PIL import Image

from render import (HERE, GLASS_BOX, GLASS_DETAIL, MASTER, SOURCE_SPLIT, TILES,
                    WINDOW_DETAIL, palette_samples, prepare_layers, save_bundle)
from render_angles import layer


def picture(image, x=0, y=0):
    data = BytesIO()
    image.save(data, format="WEBP", lossless=True, method=3)
    return [x, y, b64encode(data.getvalue()).decode("ascii")]


def changed_pixels(base, delta, y=0):
    # The original masks already include translucency and shadow at edges.
    # Preserve those pixels exactly, and leave the rest of the photograph clear.
    finish = np.uint8(np.clip(base+delta,0,255))
    changed = np.any(finish != base, axis=2)
    if not np.any(changed):
        return None
    return layer(finish, changed, (0,y))


def bake():
    (HERE/"catalogo/cocina").mkdir(exist_ok=True)
    save_bundle("cocina/base",{"base":picture(Image.open(MASTER).convert("RGB"))})
    # These photographic close-ups have more real pixels than the wide shot.
    # Keep their original raster dimensions and register them at composition.
    save_bundle("cocina/detalles",{
        "blanca":picture(Image.open(WINDOW_DETAIL),930,180),
        "transparente":picture(Image.open(GLASS_DETAIL),*GLASS_BOX[:2]),
    })
    base, walls, floors, paints, woods = prepare_layers(palette_samples())
    upper, lower = base[:SOURCE_SPLIT],base[SOURCE_SPLIT:]

    def save_changes(key, field, choices, y=0):
        result = {}
        for code,delta in choices.items():
            entry = changed_pixels(field,delta,y)
            if entry is not None:
                result[code]=entry
        save_bundle("cocina/"+key,result)

    for bond, variants in walls.items():
        save_changes("pared-"+bond,upper,variants)
    save_changes("muebles",base,paints)
    save_changes("madera",base,woods)
    for shape in ("cuadrado","hexagono"):
        save_changes(shape,lower,floors[shape],SOURCE_SPLIT)

    def save_checker(first):
        choices = {second:floors["a"][first]+floors["b"][second] for second in TILES if second!=first}
        save_changes("damero-"+first,lower,choices,SOURCE_SPLIT)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(save_checker,TILES))

    examples = HERE/"comparacion"
    examples.mkdir(exist_ok=True)
    for name in ("actual","horizontal","hexagonos"):
        pixels = base.copy()
        if name == "horizontal":
            pixels[:SOURCE_SPLIT] += walls["horizontal"]["1A"]
        if name == "hexagonos":
            pixels[SOURCE_SPLIT:] += floors["hexagono"]["T2"]
        Image.fromarray(np.uint8(np.clip(pixels,0,255))).save(
            examples/(name+".jpg"),quality=99,subsampling=0)



if __name__=="__main__":
    bake()
