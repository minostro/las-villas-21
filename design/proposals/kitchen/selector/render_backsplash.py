"""Project 60 cm material repeats onto the cooker and window walls."""
from base64 import b64encode
from io import BytesIO

import numpy as np
from PIL import Image

from angulos.geometry import ENTRADA
from layouts import projection, sample_bilinear, wall_coordinates
from render import HERE, save_bundle
from render_angles import layer, outline
from render_paint import wall_lighting
from render_table import SCENES


def backsplash_geometry(view):
    mask, light = wall_lighting(view, SCENES[view])
    height, width = mask.shape
    # Clip the existing wall mask (which already excludes taps, outlets and
    # countertop objects) at the underside of the cupboards and window sill.
    if view == "coccion":
        band = "268,524 547,499 548,460 736,456 736,491 946,473 948,537 1400,584 1400,639 876,562 302,690"
        u, v = wall_coordinates(mask.shape)
    else:
        band = "411,453 591,432 591,410 647,408 647,428 697,427 697,415 837,411 838,467 1100,484 1097,510 799,486 413,551"
        y, x = np.indices(mask.shape, dtype="float32")
        # Coordinates from the TA030 joints on either side of the corner.
        left, right = [projection(ENTRADA["wall"][i][1], x, y) for i in (1, 2)]
        u, v = [np.where(x < 799, a, b) for a, b in zip(left, right)]
    mask *= outline((width,height), [band])
    x0,y0,x1,y1 = Image.fromarray(np.uint8(mask*255)).getbbox()
    box = np.s_[y0:y1,x0:x1]
    return mask[box], light[box], u[box]/12, v[box]/12, (x0, y0)


def photo_layer(tile, mask, light, u, v, offset):
    # Average the pixel footprint over each 60 cm repeat in perspective.
    du_y,du_x = np.gradient(u)
    dv_y,dv_x = np.gradient(v)
    rgb = np.zeros((*u.shape,3), dtype="float32")
    for dx in (-.375,-.125,.125,.375):
        for dy in (-.375,-.125,.125,.375):
            sx = ((u+dx*du_x+dy*du_y)%1)*tile.shape[1]
            sy = ((v+dx*dv_x+dy*dv_y)%1)*tile.shape[0]
            rgb += sample_bilinear(tile,sx,sy)/16
    return layer(rgb*light[:,:,None], mask, offset)


def zellige_repeat(source):
    # Two laid faces in the manufacturer's S048/1122 product photo, cropped
    # between joints. Each cell represents one upright 5 × 15 cm piece.
    faces = [source.crop((177,238,361,794)),
             source.crop((0,239,178,793)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)]
    faces = [face.resize((96,288), Image.Resampling.LANCZOS) for face in faces]
    choices = faces + [face.transpose(Image.Transpose.FLIP_TOP_BOTTOM) for face in faces]
    arrangement = np.random.default_rng(1122).integers(len(choices), size=(4,12))
    sheet = Image.new("RGB", (1152,1152))
    for row, indices in enumerate(arrangement):
        for column, index in enumerate(indices):
            sheet.paste(choices[index], (column*96,row*288))
    return sheet.resize((1024,1024), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    (HERE/"catalogo/salpicadero").mkdir(exist_ok=True)
    samples = {}
    with Image.open(HERE/"muestras/w3s.webp") as source:
        samples["w3s"] = source.convert("RGB").resize((512,512), Image.Resampling.LANCZOS)
    with Image.open(HERE/"muestras/zellige-1122.webp") as source:
        samples["zellige-1122"] = zellige_repeat(source.convert("RGB"))
    textures = {}
    for code, sample in samples.items():
        buf = BytesIO()
        sample.save(buf, format="WEBP", quality=94, method=5)
        textures[code] = [0,0,b64encode(buf.getvalue()).decode()]
    save_bundle("salpicadero/textura", textures)
    for camera in ("coccion", "entrada"):
        geometry = backsplash_geometry(camera)
        save_bundle("salpicadero/"+camera, {
            code: photo_layer(np.asarray(sample,dtype="float32"), *geometry)
            for code, sample in samples.items()
        })
