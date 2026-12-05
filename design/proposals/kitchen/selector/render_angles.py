"""Bake registered finish layers for the entrance and laundry-wall photographs."""
from base64 import b64encode
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from angulos.geometry import ENTRADA, OPUESTO
from layouts import checker_coverage, floor_light, hex_floors, projection, square_floors
from render import FLOW, SOLIDS, TILES, PALETTE, flow_textures, palette_samples, ramp, save_bundle

HERE = Path(__file__).resolve().parent
SOURCES = HERE / "angulos"
BUNDLES = HERE / "catalogo/angulos"


def outline(size, shapes, holes=()):
    mask = Image.new("L", size)
    draw = ImageDraw.Draw(mask)
    for paths, value in [(shapes, 255), (holes, 0)]:
        for path in paths:
            points = [tuple(map(int, point.split(","))) for point in path.split()]
            draw.polygon(points, fill=value)
    return np.asarray(mask.filter(ImageFilter.GaussianBlur(0.65)), dtype="float32") / 255


def layer(rgb, mask, offset=(0, 0)):
    alpha = Image.fromarray(np.uint8(np.clip(mask, 0, 1)*255))
    box = alpha.getbbox()
    x, y, right, bottom = box
    image = Image.fromarray(np.uint8(np.clip(rgb[y:bottom, x:right], 0, 255)))
    image.putalpha(alpha.crop(box))
    buf = BytesIO()
    image.save(buf, format="WEBP", lossless=True, method=2)
    return [x+offset[0], y+offset[1], b64encode(buf.getvalue()).decode("ascii")]


def save(view, group, contents):
    save_bundle("angulos/"+view+"-"+group, contents)


def wall_layers(view, photo, rgb, geo, samples, save_group=save):
    size = photo.size
    y, x = np.indices(rgb.shape[:2], dtype="float32")
    smooth = np.asarray(photo.filter(ImageFilter.MedianFilter(7)), dtype="float32")
    total = np.zeros_like(y)
    horizontal = np.zeros_like(y)
    vertical = np.zeros_like(y)
    for path, points in geo["wall"]:
        mask = outline(size, [path], geo["wall_holes"])
        u, v = projection(points, x, y)
        for pattern, across, down in [(horizontal, 3, 1), (vertical, 1, 3)]:
            dx = abs((u+across/2) % across - across/2)
            dy = abs((v+down/2) % down - down/2)
            joint = 1-ramp(np.minimum(dx, dy), .019, .064)
            pattern[mask>.1] = joint[mask>.1]
        total = np.maximum(total, mask)
    # Cabinet frames, switches and the ceiling are neutral in each master.
    # Limit edge coverage to the local tile colour even at shared silhouettes.
    r,g,b = smooth.transpose(2,0,1)
    total *= ramp((r-b)/np.maximum(r,1),.16,.26)
    # Remove joints from the original horizontal bond before laying a different
    # pattern. Normalizing the blur keeps neighbouring cabinets out of the tile.
    blur = ImageFilter.GaussianBlur(10)
    light = np.asarray(Image.fromarray(np.uint8(rgb*total[:,:,None])).filter(blur), dtype="float32")
    support = np.asarray(Image.fromarray(np.uint8(total*255)).filter(blur), dtype="float32")/255
    smooth = np.where(support[:,:,None]>.09,light/np.maximum(support[:,:,None],.01),smooth)
    for pattern, joints in [("vertical", vertical), ("horizontal", horizontal), ("trabada", None)]:
        tiles = {}
        for code in SOLIDS:
            if pattern=="trabada" and code=="1A":
                continue  # The photographic base already has this finish.
            ratio = samples[code]/samples["1A"]
            if joints is None:
                # The bright, desaturated grout retains its photographed tone.
                r, g, b = rgb.transpose(2, 0, 1)
                pigment = ramp((r-b)/np.maximum(r,1), .16, .33)
                finish = rgb*(1+pigment[:,:,None]*(ratio-1))
            else:
                finish = smooth*ratio*(1-joints[:,:,None])+(smooth*.55+[92,87,82])*joints[:,:,None]
            tiles[code] = layer(finish, total)
        save_group(view, "pared-"+pattern, tiles)


def floor_geometry(photo, rgb, geo):
    mask = outline(photo.size, [geo["floor"]], geo["floor_holes"])
    box = Image.fromarray(np.uint8(mask*255)).getbbox()
    x0, y0, x1, y1 = box
    mask = mask[y0:y1, x0:x1]
    floor = rgb[y0:y1, x0:x1]
    r,g,b = floor.transpose(2,0,1)
    floor_hue = (g-b)/np.maximum(r-b,1)
    mask = mask*ramp(r-b,12,40)*(1-ramp(floor_hue,.435,.53))
    y, x = np.indices(mask.shape, dtype="float32")
    uv = projection(geo["floor_grid"], x+x0, y+y0)
    # Strip old grout before applying a different tile grid. Retain the broad
    # shadows from the peninsula and chairs in the common exposure field.
    gray = np.asarray(photo.convert("L").crop(box).filter(ImageFilter.MedianFilter(5)), dtype="float32")
    exposure = floor_light(mask, gray)
    return floor, mask, exposure, uv, (x0,y0)


def floor_layers(view, photo, rgb, geo, samples):
    floor, mask, exposure, uv, (x0,y0) = floor_geometry(photo, rgb, geo)
    targets = {code:samples[code]*([175,147,124]/samples["1A"]) for code in SOLIDS}
    targets.update({"T2":[221,197,182], "1A":[175,147,124], "7A":[161,99,75]})
    targets.update(flow_textures(uv, samples))
    # Supply a full field to the material renderer, then clip each layer once.
    ones = np.ones_like(mask)
    squares = square_floors(floor, ones, exposure, uv, targets)
    second = checker_coverage(*uv)
    for group, coverage in [("cuadrado",mask), ("baldosa-b",mask*second)]:
        save(view, group, {c:layer(floor+squares[c], coverage, (x0,y0)) for c in TILES})
    # The reference photograph supplies the hexagons for solid colours. Flow
    # uses TERRA's photographed hexagonal pieces, projected on this floor plane.
    hexes = photographic_hexes(floor,mask,(x0,y0),samples)
    flow = hex_floors(floor,mask,exposure,uv,{c:samples[c] for c in (*FLOW, "1A")},PALETTE.parent)
    for c in FLOW:
        delta = flow[c]
        finish = floor + delta/np.maximum(mask[:,:,None],.01)
        hexes[c] = layer(finish,mask,(x0,y0))
    save(view, "hexagono", hexes)


def photographic_hexes(floor,mask,offset,samples):
    r, _, b = floor.transpose(2,0,1)
    pigment = ramp((r-b)/np.maximum(r,1),.23,.46)[:,:,None]
    return {c:layer(floor*(1+pigment*(samples[c]/samples["8B"]-1)),mask,offset)
             for c in SOLIDS if c != "8B"}


def joinery_layers(view, photo, rgb, geo):
    upper = outline(photo.size, geo["upper"], geo["glass"]+geo["paint_holes"])
    lower = outline(photo.size, geo["lower"], geo["paint_holes"])
    # Highlights and polished metal stay silver within the cabinet silhouettes.
    r,g,b = rgb.transpose(2,0,1)
    neutral = ramp(np.minimum(r,b), 85, 180)*(1-ramp(r-b, 28, 62))
    save(view, "muebles", {
        "calido":layer(rgb*[1.018,.957,.892],np.maximum(upper,lower)*neutral),
        "bicolor":layer(rgb*[.805,.705,.598],lower*neutral),
    })
    glass = outline(photo.size, geo["glass"])
    soft = np.asarray(photo.filter(ImageFilter.GaussianBlur(6)),dtype="float32")
    save(view,"cristal", {"esmerilado":layer(.75*soft+[47,46,43],glass)})
    wood = outline(photo.size, geo["wood"], geo["wood_holes"])
    save(view,"madera",wood_finishes(photo,rgb,wood))


def wood_finishes(photo,rgb,wood):
    # Sample actual timber from the upper-right cupboard in the reverse survey
    # photograph. White-painted rails supply the shape and lighting of the trim.
    sample = HERE.parents[3]/"site/photos/building-survey/page-38-image180.jpg"
    with Image.open(sample) as image:
        grain = np.asarray(image.convert("L").crop((373,100,419,158)),dtype="float32")
    grain = np.tile(grain,(photo.height//grain.shape[0]+1,photo.width//grain.shape[1]+1))
    grain = grain[:photo.height,:photo.width]
    shade = (np.mean(rgb,axis=2)/226)**1.20 * (1+(grain-np.mean(grain))/500)
    return {code:layer(shade[:,:,None]*tone,wood*ramp(rgb[:,:,0],42,128))
                        for code,tone in [("miel",[177,110,48]),("claro",[205,173,136]),("nogal",[116,80,54])]}


def entrance_window():
    """Register the approved close-up to the blind and panes of the wide shot."""
    from render import WINDOW_DETAIL
    close = Image.open(WINDOW_DETAIL).convert("RGB")
    # Points run clockwise from the top left. The blind face and pleats lie on
    # different planes. The jamb, handles, and objects at the sill stay in the wide shot.
    cloth = [(41,101),(422,39),(409,211),(36,222)]
    crease = [(36,222),(409,211),(406,249),(40,251)]
    fabric = [(851,282),(1074,269),(1073,366),(850,368)]
    fold = [(850,368),(1073,366),(1074,387),(854,386)]
    panes = [
        ([(76,252),(173,252),(169,320),(73,313)],
         [(880,387),(945,387),(945,436),(880,434)]),
        ([(207,252),(340,250),(333,330),(202,323)],
         [(966,388),(1044,389),(1044,438),(966,436)]),
    ]
    x0,y0 = 845,262
    factor = 2
    result = {}
    for key, quads in [("estor",[(cloth,fabric),(crease,fold)]),("lamas",panes)]:
        detail = Image.new("RGBA",(465,365))
        for source, target in quads:
            points = [(factor*(x-x0),factor*(y-y0)) for x,y in target]
            system, values = [], []
            for (x,y),(sx,sy) in zip(points,source):
                sx,sy = sx*close.width/518,sy*close.height/430
                system += [[x,y,1,0,0,0,-sx*x,-sx*y],[0,0,0,x,y,1,-sy*x,-sy*y]]
                values += [sx,sy]
            coeff = np.linalg.solve(system,values)
            patch = close.transform(detail.size,Image.Transform.PERSPECTIVE,coeff,Image.Resampling.BICUBIC)
            alpha = Image.new("L",detail.size)
            ImageDraw.Draw(alpha).polygon(points,fill=255)
            patch.putalpha(alpha.filter(ImageFilter.GaussianBlur(1)))
            detail.alpha_composite(patch)
        data = BytesIO()
        detail.save(data, format="WEBP",lossless=True,method=3)
        result[key] = [x0,y0,b64encode(data.getvalue()).decode("ascii")]
    save("entrada","detalle-ventana",result)


def bake(view, geo, samples):
    source = SOURCES/(view+".webp")
    with Image.open(source) as image:
        photo = image.convert("RGB")
    save(view,"base",{"base":[0,0,b64encode(source.read_bytes()).decode("ascii")]})
    rgb = np.asarray(photo,dtype="float32")
    wall_layers(view,photo,rgb,geo,samples)
    floor_layers(view,photo,rgb,geo,samples)
    joinery_layers(view,photo,rgb,geo)
    print("Saved",view,flush=True)


if __name__ == "__main__":
    BUNDLES.mkdir(parents=True,exist_ok=True)
    entrance_window()
    colors = palette_samples()
    for name, geometry in [("entrada", ENTRADA), ("frente-opuesto", OPUESTO)]:
        bake(name,geometry,colors)
