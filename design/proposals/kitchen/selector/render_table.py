"""Bake the furniture-free portion of each view at the original camera resolution."""
import sys

import numpy as np
from PIL import Image, ImageFilter

from angulos.geometry import ENTRADA, OPUESTO
from layouts import floor_coordinates, projection
from render import HERE, MASTER, palette_samples, ramp, save_bundle
from render_angles import layer, outline, photographic_hexes, wall_layers, wood_finishes
from render_formats import bake, wall_geometry

# Native camera coordinates. The scene outlines enclose the removed table and
# seats; the separate floor silhouette runs up to the newly visible plinths.
SCENES = {
    "entrada": {
        "original": HERE/"angulos/entrada.webp",
        "patch": "708,728 752,689 755,665 843,612 865,612 1110,636 1207,656 1265,552 1288,552 1293,605 1264,784 1250,941 706,941",
        "floor": "331,941 398,904 414,894 418,882 748,705 829,664 895,676 1028,701 1073,699 1091,684 1110,687 1124,687 1229,703 1203,765 1205,941",
        "cabinet": ["747,554 835,523 894,532 895,663 829,649 799,669 748,696",
                    "1029,534 1094,533 1092,679 1070,695 1028,698",
                    "1208,784 1535,854 1535,941 1207,941"],
        "trim": "1110,568 1269,568 1268,599 1242,667 1229,701 1110,686",
        "wall": "1096,605 1109,605 1109,684 1092,682",
        "geometry": ENTRADA,
        "plane": 2,
    },
    "frente-opuesto": {
        "original": HERE/"angulos/frente-opuesto.webp",
        "patch": "562,653 585,637 894,637 1002,635 1064,616 1121,604 1204,629 1205,676 1306,676 1352,695 1448,733 1448,1086 562,1086",
        "floor": "299,975 328,942 551,947 561,938 573,938 576,929 1121,928 1127,937 1137,937 1141,861 1448,858 1448,1086 306,1086",
        "cabinet": ["568,663 1139,662 1132,936 1126,936 1120,928 576,928 568,938"],
        "trim": "1361,601 1374,601 1349,859 1333,859",
        "wall": "1118,606 1358,605 1333,837 1140,837 1147,662 1158,658 1158,646",
        "geometry": OPUESTO,
        "plane": 1,
    },
    "coccion": {
        "original": MASTER,
        "patch": "979,1086 1025,1009 1048,990 1217,992 1224,933 1240,925 1448,1014 1448,1086",
        "floor": "519,1086 913,817 997,852 997,864 1176,954 1199,963 1204,960 1218,926 1248,932 1294,933 1312,928 1320,913 1337,914 1448,956 1448,1086",
    },
}


def floor_exposure(photo, mask, checker):
    # Average the photographed floor light without sampling adjoining appliances.
    # A larger footprint also removes the cream/sand checks in the cooking view.
    gray = np.asarray(photo.convert("L"), dtype="float32")
    blur = ImageFilter.GaussianBlur(52 if checker else 14)
    def smooth(values):
        return np.asarray(Image.fromarray(np.uint8(values)).filter(blur), dtype="float32")
    support = smooth(255*mask)
    light = smooth(gray*mask)*255/np.maximum(support,1)
    return np.clip(light/np.median(light[mask>.95]),.52,1.22)[:,:,None]


def render(view):
    scene = SCENES[view]
    samples = palette_samples()
    photo = Image.open(scene["original"]).convert("RGB")
    repair = Image.open(HERE/"angulos/sin-mesa"/(view+".webp"))
    photo.paste(repair,(0,photo.height-repair.height))
    rgb = np.asarray(photo,dtype="float32")
    patch = outline(photo.size,[scene["patch"]])
    floor = outline(photo.size,[scene["floor"]])
    coverage = np.maximum(patch,floor)
    details = {"base":layer(rgb,coverage)}
    prefix = "sin-mesa/"+view+"-"
    (HERE/"catalogo/sin-mesa").mkdir(exist_ok=True)
    if view != "coccion":
        lower = outline(photo.size,scene["cabinet"])*patch
        r,_,b = rgb.transpose(2,0,1)
        neutral = ramp(np.minimum(r,b),85,180)*(1-ramp(r-b,28,62))
        for code,tint in [("calido",[1.018,.957,.892]),("bicolor",[.805,.705,.598])]:
            details[code] = layer(rgb*tint,lower*neutral)
        trim = outline(photo.size,[scene["trim"]])*patch
        details.update(wood_finishes(photo,rgb,trim))
        # Use the same camera calibration as the existing wall all the way down
        # to the skirting. Limit paint and wall layers to the reconstructed area.
        geo = scene["geometry"]
        wall = {"wall":[(scene["wall"],geo["wall"][scene["plane"]][1])],"wall_holes":[]}
        def save_wall(_view,group,options):
            save_bundle(prefix+group,options)
        wall_layers(view,photo,rgb,wall,samples,save_wall)
        bake(view,"paredes",*wall_geometry(photo,rgb,wall),samples,prefix=prefix+"pared-")
    save_bundle(prefix+"escena",details)

    x0,y0,x1,y1 = Image.fromarray(np.uint8(floor*255)).getbbox()
    mask = floor[y0:y1,x0:x1]
    light = floor_exposure(photo.crop((x0,y0,x1,y1)),mask,view=="coccion")
    if view=="coccion":
        u,v = floor_coordinates((y1-y0,photo.width),y0)
        u,v = u[:,x0:x1],v[:,x0:x1]
    else:
        y,x = np.indices(mask.shape,dtype="float32")
        u,v = projection(scene["geometry"]["floor_grid"],x+x0,y+y0)
        save_bundle(prefix+"hexagono",photographic_hexes(rgb[y0:y1,x0:x1],mask,(x0,y0),samples))
    bake(view,"sin-mesa",mask,light,(u*15,v*15),(x0,y0),samples)


if __name__=="__main__":
    for camera in sys.argv[1:] or SCENES:
        render(camera)
