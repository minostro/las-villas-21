"""Bake the smooth plaster lighting at the native size of each editable photo."""
import numpy as np
from PIL import Image, ImageFilter

from layouts import wall_coverage
from render import HERE, SOURCE_SPLIT, cooking_wall_mask, save_bundle
from render_angles import layer, outline
from render_table import SCENES


def wall_lighting(view, scene):
    photo = Image.open(scene["original"]).convert("RGB")
    repair = Image.open(HERE/"angulos/sin-mesa"/(view+".webp"))
    photo.paste(repair, (0, photo.height-repair.height))
    rgb = np.asarray(photo, dtype="float32")
    geometry = scene.get("geometry")
    if geometry is None:
        coverage = np.zeros(rgb.shape[:2], dtype="float32")
        coverage[:SOURCE_SPLIT] = wall_coverage(cooking_wall_mask(rgb, photo.size)[:SOURCE_SPLIT])
    else:
        paths = [path for path, _ in geometry["wall"]]
        coverage = outline(photo.size, paths, geometry["wall_holes"])
        # The table-free photographs expose additional wall below the counter.
        patch = outline(photo.size, [scene["patch"]])
        revealed = outline(photo.size, [scene["wall"]])
        coverage = np.maximum(coverage*(1-patch), revealed*patch)
    # Close the thin photographed grout lines and average lighting only within
    # the wall silhouette. Cupboards, window frames and appliances keep their edges.
    alpha = Image.fromarray(np.uint8(255*coverage))
    alpha = alpha.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    coverage = np.asarray(alpha, dtype="float32")/255
    blur = ImageFilter.GaussianBlur(8)
    weight = np.asarray(alpha.filter(blur), dtype="float32")
    gray = np.asarray(photo.convert("L"), dtype="float32")
    weighted = Image.fromarray(np.uint8(gray*coverage)).filter(blur)
    field = np.asarray(weighted, dtype="float32")*255/np.maximum(weight,1)
    # 1A under each photographed exposure provides the plaster shading.
    shade = np.clip(field / np.median(gray[coverage>.95])*.88, .22, 1)
    return coverage, shade


def bake(view, scene):
    coverage, shade = wall_lighting(view, scene)
    values = np.broadcast_to(shade[:,:,None]*255, (*shade.shape,3))
    save_bundle("paredes/"+view+"-pintura", {"luz":layer(values, coverage)})


if __name__ == "__main__":
    for name, data in SCENES.items():
        bake(name, data)
