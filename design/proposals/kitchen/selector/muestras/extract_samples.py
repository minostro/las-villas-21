"""Extract sRGB tile faces and order swatches from the owner's two photographs."""
import argparse
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageCms

OUT = Path(__file__).resolve().parent / "fisicas"
# Interior corners clockwise from top left, on the 2752 × 3669 reference image.
FACES = {
    "10B": [(1071,1072),(1478,1072),(1447,1462),(1041,1456)],
    "10B-2": [(1533,1075),(1950,1065),(1925,1465),(1504,1463)],
    "2B": [(1011,1521),(1435,1525),(1389,1938),(975,1922)],
    "2B-2": [(1478,1535),(1917,1535),(1892,1942),(1444,1938)],
    "T2": [(977,1980),(1389,1991),(1357,2416),(921,2405)],
    "9A": [(1441,1995),(1879,2002),(1858,2422),(1416,2421)],
    "T3": [(909,2469),(1349,2489),(1321,2935),(872,2911)],
    "T3-2": [(1403,2495),(1853,2501),(1835,2953),(1381,2936)],
    "7A": [(862,2974),(1309,3000),(1286,3469),(819,3450)],
    "7A-2": [(1364,3003),(1836,3022),(1819,3500),(1334,3479)],
}


def srgb(path):
    with Image.open(path) as image:
        profile = image.info.get("icc_profile")
        if profile:
            return ImageCms.profileToProfile(image, ImageCms.ImageCmsProfile(BytesIO(profile)),
                                             ImageCms.createProfile("sRGB"), outputMode="RGB")
        return image.convert("RGB")


def extract(photo, order):
    photo, order = srgb(photo), srgb(order)
    if photo.width * 4 != photo.height * 3 or order.size != (1148, 1106):
        raise ValueError("Expected the portrait sample photo and its 1148 × 1106 order screenshot")
    for name, (tl,tr,br,bl) in FACES.items():
        corners = tuple(v for x,y in (tl,bl,br,tr) for v in (x*photo.width/2752,y*photo.height/3669))
        face = photo.transform((448,448), Image.Transform.QUAD, corners, Image.Resampling.BICUBIC)
        face.resize((320,320),Image.Resampling.LANCZOS).save(OUT/(name+".webp"),lossless=True)
    for code, y in zip(("2B","10B","9A","T2","T3","7A"),(117,279,441,603,765,927)):
        order.crop((110,y+8,206,y+104)).save(OUT/(code+"-digital.webp"),lossless=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("photo",type=Path)
    parser.add_argument("order",type=Path)
    args=parser.parse_args()
    extract(args.photo,args.order)
