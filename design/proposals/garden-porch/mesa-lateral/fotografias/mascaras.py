"""Recrear las máscaras de barro fotografiado. Coordenadas sobre una copia de 420 × 748.
Los marcos blancos, la celosía, el mobiliario y el raíl quedan fuera del revestimiento.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
DOSSIER = HERE.parents[3] / "dossier-images/current"
ROOT = HERE.parents[4]
# Heights at the left/right image edges, on the 420 × 748 reference. Facing
# the lawn, the dossier moves the dark line up to the grass. Register the
# actual rail from IMG_2962 (00:57.20) to each edit using the lawn edge.
# Facing the house, the upper edge of the photographed rail can be traced
# directly at x=0 and x=120. Its far edge is about nine reference pixels lower.
LAWN = {  # grass edge, then the porch-side edge of the rail (x=0, x=420)
    "actual": ((352, 366), (369, 403)),
    "lateral": ((351, 366), (368, 403)),
    "madera": ((351, 366), (368, 403)),
    "vacio": ((355, 366), (372, 403)),
}
REVERSE = {"actual": (685, 732), "lateral": (685, 732),
           "madera": (686, 732), "vacio": (685, 732)}

def project_strip(photo, source_size, source_points, target_points, w, h, top, bottom):
    """Sample the original exterior paving in the edited camera's coordinates."""
    matrix, target = [], []
    for (x, y), (u, v) in zip(target_points, source_points):
        x, y = x*w/420, y*h/748-top
        u, v = u*photo.width/source_size[0], v*photo.height/source_size[1]
        matrix.extend(((x,y,1,0,0,0,-u*x,-u*y), (0,0,0,x,y,1,-v*x,-v*y)))
        target.extend((u,v))
    mapping = np.linalg.solve(matrix, target)
    return photo.transform((w,bottom-top), Image.Transform.PERSPECTIVE, mapping,
                           resample=Image.Resampling.BICUBIC)

def boundary(view, layout, rgb, coverage):
    h,w=coverage.shape
    x=(np.arange(w)+.5)*420/w
    y=(np.arange(h)[:,None]+.5)*748/h
    if view=="salon":
        grass, rail=LAWN[layout]
        grass_y=np.interp(x,(0,420),grass)
        rail_y=np.interp(x,(0,420),rail)
        top,bottom=round(345*h/748),round(405*h/748)
        inside=np.clip((y-rail_y)*h/748+.5,0,1)
        outside=np.clip((y-grass_y)*h/748+.5,0,1)*(1-inside)
        # The cleared diagonal site photograph contains a continuous strip
        # of the original stone and rail, even where the edited chairs move.
        with Image.open(ROOT/"design/proposals/house/media/ground/porche-desde-salon.webp") as donor:
            patch=project_strip(donor,(600,336),[(260,202),(420,259),(420,315),(260,236)],
                                [(0,grass[0]),(420,grass[1]),(420,rail[1]),(0,rail[0])],
                                w,h,top,bottom)
        shade=rgb[top:bottom] @ [.26,.62,.12]
        weight=coverage[top:bottom]
        # Preserve the furniture shadows without duplicating red-tile joints
        # on the old stone. Mask before blurring to exclude chairs and glass.
        blur=ImageFilter.GaussianBlur(radius=3*w/420)
        numerator=np.asarray(Image.fromarray(np.uint8(shade*weight/255)).filter(blur), dtype=float)
        denominator=np.asarray(Image.fromarray(weight).filter(blur),dtype=float)
        shade=np.divide(numerator*255,denominator,out=shade,where=denominator>0)
        exposed=weight>245
        light=np.percentile(shade[exposed],85) if exposed.any() else 120
        shading=np.clip(shade/light,.30,1.05)
        patch=Image.fromarray(np.uint8(np.clip(np.asarray(patch)*shading[:,:,None],0,255)))
        alpha=np.uint8(np.rint(coverage[top:bottom]*outside[top:bottom]))
    else:
        left,right=REVERSE[layout]
        rail_y=left+x*(right-left)/120
        top,bottom=round(680*h/748),h
        inside=np.clip((rail_y-y)*h/748+.5,0,1)
        # In this direction the return is unobstructed. Register the original
        # IMG_2962 (01:35.87) to the rail on the authored image.
        with Image.open(ROOT/"site/video-stills/garden-porch/comedor-desde-jardin.jpg") as donor:
            patch=project_strip(donor,(420,748),[(0,675),(120,724),(120,784),(0,735)],
                                [(0,left),(120,right),(120,right+60),(0,left+60)],
                                w,h,top,bottom)
        alpha=np.uint8(np.rint(255*np.clip((y[top:bottom]-rail_y-6)*h/748+.5,0,1)))
    patch.putalpha(Image.fromarray(alpha))
    patch.save(HERE/f"{layout}-{view}-exterior.webp",lossless=True,method=5)
    return np.uint8(np.rint(coverage*inside))

# El aluminio y la madera reciben luz reflejada del barro. Estas siluetas
# protegen también los travesaños finos y las patas por delante del suelo.
EXCLUDE = {
    ("lateral", "salon"): [
        "5,431 93,324 219,319 247,433 247,451 5,449",
        "39,404 196,405 195,538 188,548 77,546 69,538",
        "5,449 20,449 28,593 13,594",
        "232,447 248,447 245,598 231,598",
        "60,532 72,532 63,688 51,688",
        "198,448 209,448 215,688 202,688",
        "63,629 202,630 202,642 62,640",
        "74,541 200,540 200,552 76,551",
        "18,493 43,454 48,454 25,506",
        "252,458 276,521 269,521 248,472",
    ],
    ("actual", "salon"): [
        "0,344 47,329 309,333 330,345 356,433 353,450 0,412",
        "89,344 265,347 263,522 252,521 137,509 128,504",
        "0,368 70,504 63,505 0,484",
        "74,490 89,493 75,635 64,634",
        "123,493 136,499 127,628 114,627",
        "267,445 281,445 275,650 263,649",
        "0,570 68,588 68,595 0,577",
        "129,581 264,601 264,609 128,589",
        "330,448 351,449 330,593 316,592",
        "296,537 394,455 400,454 400,460 300,544 293,543",
    ],
    ("madera", "salon"): [
        "0,400 45,359 350,360 387,426 386,442 0,440",
        "0,416 137,418 141,464 138,543 13,540 0,535",
        "202,418 343,415 347,451 346,537 201,541",
        "135,453 149,455 143,603 134,603",
        "199,451 208,453 206,605 199,605",
        "335,449 346,452 342,607 332,606",
        "366,435 387,432 375,577 358,577",
        "157,442 167,442 168,544 162,544",
    ],
    ("madera", "jardin"): [
        "12,476 240,470 261,449 263,455 250,500 15,501",
        "24,487 101,486 103,548 33,543",
        "139,488 218,486 223,554 143,552",
        "14,495 25,497 25,575 15,578",
        "29,507 36,508 34,593 29,592",
        "96,502 102,503 101,608 96,607",
        "137,499 144,500 143,611 137,610",
        "215,500 222,496 220,619 215,618",
        "240,496 252,494 249,604 240,604",
    ],
    ("lateral", "jardin"): [
        "222,520 325,522 326,627 229,623",
        "188,541 200,542 198,658 188,658",
        "350,547 361,547 363,669 351,668",
        "220,612 228,614 224,709 217,708",
        "320,618 327,619 336,718 329,717",
        "225,674 329,680 329,691 224,685",
    ],
    ("actual", "jardin"): [
        "91,502 146,504 151,551 99,544",
        "92,539 98,543 74,609 69,607",
        "151,544 156,546 143,633 137,631",
        "81,585 145,602 144,610 80,593",
        "195,504 204,508 202,607 194,606",
    ],
}
for view,number in (("salon","01"),("jardin","02")):
    for layout in ("actual","lateral","madera","vacio"):
        file = DOSSIER / f"page-56-{number}.jpg" if layout=="actual" else HERE / f"{layout}-{view}.webp"
        with Image.open(file) as im:
            w,h=im.size
            rgb=np.asarray(im.convert("RGB"),dtype=np.float32)
        r,g,b=rgb.transpose(2,0,1)
        ramp=lambda a: np.clip(a,0,1)
        # Barro 7A en sombra y al sol. La madera y la lona son más amarillas o neutras.
        hue=(g-b)/np.maximum(r-b,1)
        satur=(r-b)/np.maximum(r,1)
        alpha=ramp((.55-hue)/.065)*ramp((satur-.33)/.10)*ramp((r-g-13)/13)
        domain=Image.new("L",(w,h),0); draw=ImageDraw.Draw(domain)
        px=lambda pts:[(round(x*w/420),round(y*h/748)) for x,y in pts]
        top=[(0,346),(420,362)] if view=="salon" else [(0,503),(80,506),(294,531),(420,545)]
        draw.polygon(px([*top,(420,748),(0,748)]),fill=255)
        for points in EXCLUDE.get((layout,view),[]):
            draw.polygon(px([tuple(map(float, pair.split(","))) for pair in points.split()]),fill=0)
        val=np.rint(alpha*np.asarray(domain)).astype('uint8')
        clean=Image.fromarray(val).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
        coverage=Image.fromarray(boundary(view,layout,rgb,np.asarray(clean)))
        mask=Image.frombytes("P",coverage.size,coverage.tobytes());mask.putpalette([255]*768)
        mask.save(HERE/f"{layout}-{view}-mask.png",transparency=bytes(range(256)),optimize=True)
