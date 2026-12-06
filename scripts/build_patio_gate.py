"""Rectify observed courtyard surfaces without extrapolating beyond photographed pixels.

From the repository root, run with Python, OpenCV and NumPy:
    python scripts/build_patio_gate.py /path/to/IMG_2958.mp4

Coordinates in PIXELS use the upright original 512 × 910 image. The first
corner is bottom left viewed from inside the patio. WORLD uses drawing X,
metres above finished floor, drawing Y. Exterior dimensions are provisional.
The cupboard, rear gate leaf, soffit and the two dividing-wall planes have
different depths. Do not flatten the portal into a single front elevation.
"""
import argparse
import hashlib
import json
from pathlib import Path

from patio_registration import street_corners

import cv2
import numpy as np


MEDIA = Path("design/proposals/house/media/ground/patio-surfaces/gate")
ROOT = Path(__file__).resolve().parents[1]
VIDEO_SHA = "26d60afd1bff447312998d8b4e5af6069f8b24c75ec4523c6321d5cb21d80646"

def front(left, right, bottom, top, z):
    return [[left, bottom, z], [right, bottom, z], [right, top, z], [left, top, z]]


def west(gate, house, bottom, top):
    return [[198.18, bottom, gate], [198.18, bottom, house],
            [198.18, top, house], [198.18, top, gate]]


def surface(key, label, frame, pixels, corners, size, **kwargs):
    return dict(id=key, label=label, frame=frame, pixels=pixels, corners=corners, size=size, **kwargs)


# Near edge of the canopy is 0.39 m in front of the surveyed gate line.
# The step conceals the foot of the pier. The editable tile skirting ends
# at 0.12 m; the two plaster panels begin directly above it. At f620 the
# high part spans about 6.9 regular floor-tile pitches and at f660 the low
# part spans 3.3. On the adopted footprint, Y705 + (816.2-705)*6.9/10.2
# puts the stepped joint at Y780. This ratio does not assume a tile size.
utility_pixels = [[240,573],[449,589],[477,122],[235,157]]
utility_world = front(231.7,198.05,.125,2.52,816.18)
cupboard_wide = [[324,599],[424,605],[450,289],[330,297]]
cupboard_close = [[160,869],[280,722],[279,211],[101,109]]

def cupboard_world():
    plane = np.float32([[utility_world[i][0], utility_world[i][1]] for i in range(4)])
    h = cv2.getPerspectiveTransform(np.float32(utility_pixels), plane)
    xy = cv2.perspectiveTransform(np.float32([cupboard_wide]), h)[0]
    return [[round(float(x),3),round(float(y),3),816.08] for x,y in xy]


surfaces = [
    surface("cancela-hoja", "Cancela metálica y tirador", 50,
            [[116,525],[237,533],[235,295],[100,299]],
            front(266.95,232.05,.165,1.85,827.80), (140,241)),
    surface("cancela-dintel", "Frente del dintel de la cancela", 50,
            [[29,170],[480,117],[484,62],[26,130]],
            front(275.2,198,2.52,2.78,816.12), (457,62)),
    surface("cancela-sofito", "Luz en el techo de la entrada", 50,
            [[115,260],[235,263],[234,158],[77,179]],
            [[267,2.515,834.55],[232,2.515,834.55],
             [232,2.515,816.19],[267,2.515,816.19]], (158,105)),
    surface("cancela-pilar", "Pilar exterior de la cancela", 50,
            [[76,532],[100,529],[77,180],[47,184]],
            front(274.94,267,.165,2.52,816.18), (30,353)),
    surface("cancela-jamba", "Cara interior del pilar de la cancela", 50,
            [[101,529],[113,523],[114,220],[78,181]],
            [[266.92,.165,816.19],[266.92,.165,827.9],
             [266.92,2.515,827.9],[266.92,2.515,816.19]], (36,347),
            holes=[[(98,296),(240,293),(240,535),(114,529)],
                   [(113,258),(238,261),(239,296),(115,299)]]),
    # The opening over the iron leaf sees the same distant street trees as
    # the lattice. Leave it open so their parallax continues through the gate.
    # The board, step and detailed door are independent foreground surfaces.
    # Omit their pixels so the wider shot cannot duplicate edges around them.
    surface("armario-muro", "Frente de instalaciones y aplique", 50,
            utility_pixels, utility_world, (245,464),
            holes=[[(273,455),(316,455),(312,605),(271,602)],
                   [(237,547),(274,550),(273,615),(235,615)],
                   [(329,294),(452,287),(427,608),(321,603)]]),
    # Four door corners are visible in both frames. Frame 750 provides over
    # twice the vertical samples for the vents, hardware and enamel seams.
    surface("armario-puerta", "Puerta ventilada del armario de instalaciones", 750,
            cupboard_close, cupboard_world(), (165,721), also=[50],
            enamel_reference=True, extra_source="Inspección · pág. 12, imagen 67 (color del esmalte)"),
    surface("armario-tablero", "Tablero apoyado junto al armario", 50,
            [[275,596],[308,599],[313,459],[276,458]],
            [[225.55,.015,814.95],[219.92,.015,814.95],
             [219.38,.854,816.03],[225.39,.856,816.03]], (38,142)),
    surface("medianera-baja", "Tramo bajo de la medianera oeste", 660,
            [[116,696],[465,702],[459,113],[103,211]],
            west(816.18,780,.125,2.64), (360,588)),
    surface("medianera-albardilla", "Albardilla del tramo bajo", 660,
            [[105,199],[459,101],[456,66],[105,168]],
            west(816.18,780,2.64,2.80), (365,38)),
    # Four matches on the curb and at 2.64 m establish the reference
    # homography. Its upper extension is clipped to the actual high wall
    # pixels. The camera tilted up earlier in the walk and supplies a second
    # overlapping observation of the high section at the house end.
    surface("medianera-alta", "Tramo alto de la medianera oeste", 620,
            [[73,741],[454,581],[441,314],[83,118]],
            west(780,705,.125,5.85), (435,1060), also=[570], refheight=2.64,
            extra_source="Inspección · pág. 1, imagen 14"),
]


def bgr_masked(image, polygon=None, holes=()):
    mask = np.full(image.shape[:2], 255 if polygon is None else 0, np.uint8)
    if polygon is not None:
        cv2.fillPoly(mask, [np.int32(polygon)], 255)
    for hole in holes:
        cv2.fillPoly(mask, [np.int32(hole)], 0)
    return np.dstack((image, mask))


def sample(capture, number):
    capture.set(cv2.CAP_PROP_POS_FRAMES, number)
    ok, frame = capture.read()
    if not ok or frame.shape[:2] != (910,512):
        raise ValueError(f"Missing native upright frame {number}")
    return frame


def warp(src, transform, size):
    # Premultiply before filtering at the boundaries of occlusions.
    a = src[:,:,3:4].astype(np.float32)/255
    pixels = np.dstack((src[:,:,:3]*a, a*255))
    out = cv2.warpPerspective(pixels, transform, size)
    alpha = out[:,:,3:4]
    rgb = out[:,:,:3]*255/np.maximum(alpha, 1)
    return np.uint8(np.clip(np.dstack((rgb,alpha))+.5, 0, 255))


def fill_from_photo(primary, secondary, radius):
    # Match the exposures using the overlapping observed plaster, then blend
    # at the native frame edge. Color correction is per frame and channel.
    p, s = primary[:,:,3], secondary[:,:,3]
    overlap = (p == 255) & (s == 255)
    delta = np.median(primary[:,:,:3][overlap].astype(np.int16) -
                      secondary[:,:,:3][overlap].astype(np.int16), axis=0)
    secondary_rgb = np.clip(secondary[:,:,:3].astype(np.float32)+delta, 0, 255)
    distance = cv2.distanceTransform(np.uint8(p>127),cv2.DIST_L2,3)
    mix = np.clip(distance/radius,0,1) * (p.astype(np.float32)/255)
    mix[s == 0] = 1
    rgb = np.rint(primary[:,:,:3]*mix[:,:,None]+secondary_rgb*(1-mix[:,:,None]))
    return np.dstack((np.uint8(rgb),np.maximum(p,s)))


def texture(patch, frames):
    w,h = patch["size"]
    top = 0 if "refheight" not in patch else (h-1)*(5.85-patch["refheight"])/(5.85-.125)
    dest = np.float32([[0,h-1],[w-1,h-1],[w-1,top],[0,top]])
    transform = cv2.getPerspectiveTransform(np.float32(patch["pixels"]), dest)
    if "refheight" not in patch:
        image = frames[patch["frame"]]
        if patch.get("enamel_reference"):
            # Match the same enamel panel in the reverse inspection. The
            # close video was balanced for sunny sky while the cupboard was
            # in blue shade. Keep the handle, vent relief and wear intact.
            inspection = cv2.imread(str(ROOT / "site/photos/building-survey/page-12-image67.jpg"))
            neutral = np.median(inspection[222:267,461:471],axis=(0,1))
            source = np.median(image[361:470,173:219],axis=(0,1))
            image = np.uint8(np.clip(np.rint(image*neutral/source),0,255))
        return warp(bgr_masked(image, holes=patch.get("holes", [])),transform,(w,h))
    # Forward/back-checked Lucas-Kanade tracks on the plaster only, over
    # 25 two-frame intervals. At frame 570, 39/48 tracked points survived
    # the 1.3 px RANSAC fit. The roof/sky, hoop and floor are outside the
    # following native-image masks. The two photographs overlap on plaster.
    to570 = np.array([[2.0375007,-.0573638,-420.0525736],
                      [.9905416,1.465091,-258.1139216],
                      [.0019054,-.00028,1.]])
    masks = {
        620: [(84,0),(433,0),(438,58),(438,232),(428,329),(419,342),
              (427,368),(444,385),(454,581),(73,741)],
        570: [(0,0),(234,0),(293,105),(255,141),(250,334),
              (244,380),(246,405),(267,463),(269,605),(0,771)]
    }
    wide = warp(bgr_masked(frames[620], masks[620]), transform, (w,h))
    high = warp(bgr_masked(frames[570], masks[570]), transform @ np.linalg.inv(to570), (w,h))
    video = fill_from_photo(wide,high,35)
    # The inspection lateral view exposes the upper part cropped by the
    # phone. The original source has been rotated upright without resampling.
    # Register the toe of the wall and the 5.44 m house eave on this plane;
    # outside-image anchors follow their vanishing lines and contribute zero
    # colour. Only visible plaster inside the inspection polygon is sampled.
    inspection = cv2.imread(str(ROOT / "design/proposals/house/media/ground/patio-fachada-inspeccion.jpg"))
    inspection_controls = np.float32([[-106,671],[115,567],[135,108],[-5,-41]])
    eave = (h-1)*(5.85-5.44)/(5.85-.125)
    eave_dest = np.float32([[0,h-1],[w-1,h-1],[w-1,eave],[0,eave]])
    inspection_h = cv2.getPerspectiveTransform(inspection_controls,eave_dest)
    plaster = [(0,0),(139,0),(201,88),(133,106),(121,274),
               (98,276),(95,338),(87,345),(86,377),(110,566),(0,614)]
    top = warp(bgr_masked(inspection,plaster),inspection_h,(w,h))
    return fill_from_photo(video,top,50)


def still_path(frame):
    return MEDIA / f"visita-{frame:04d}.webp"


def stamp(frame):
    seconds = frame/30
    return f"IMG_2958 · 00:{seconds:05.2f}".replace(".", ",")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path)
    args = parser.parse_args()
    if hashlib.sha256(args.video.read_bytes()).hexdigest() != VIDEO_SHA:
        raise ValueError("Expected the indexed original IMG_2958.mp4")
    capture = cv2.VideoCapture(str(args.video))
    out = ROOT / MEDIA
    out.mkdir(parents=True, exist_ok=True)
    numbers = {n for p in surfaces for n in [p["frame"],*p.get("also", [])]}
    frames = {n: sample(capture,n) for n in sorted(numbers)}
    capture.release()
    lossless = [cv2.IMWRITE_WEBP_QUALITY,101]
    for n,image in frames.items():
        assert cv2.imwrite(str(ROOT / still_path(n)),image,lossless)
    items = []
    for p in surfaces:
        image = texture(p,frames)
        dest = MEDIA / (p["id"]+".webp")
        assert cv2.imwrite(str(ROOT / dest),image,lossless)
        item = {k:p[k] for k in ("id","label","corners")}
        item["corners"] = street_corners(item["corners"])
        item.update(image=dest.as_posix(), original=still_path(p["frame"]).as_posix(),
                    sources=[stamp(n) for n in [p["frame"],*p.get("also",[])]])
        if p.get("extra_source"):
            item["sources"].append(p["extra_source"])
        items.append(item)
    text = ["// World-space registration from IMG_2958. Rebuild with scripts/build_patio_gate.py.",
            "window.terracePhotoSurfaces ??= [];", "window.terracePhotoSurfaces.push("]
    for i,item in enumerate(items):
        text += ["  {"] + ["    "+k+": "+json.dumps(v,ensure_ascii=False,separators=(',',':'))+
                          ("," if pos+1<len(item) else "") for pos,(k,v) in enumerate(item.items())]
        text += ["  }"+("," if i+1<len(items) else "")]
    text += [");",""]
    (ROOT / "design/proposals/house/floor-model/patio-gate.js").write_text("\n".join(text))


if __name__ == "__main__":
    main()
