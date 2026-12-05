"""Rebuild the gallery surface maps with SegFormer B2 ADE20K (ONNX), OpenCV and Pillow.

Run with a local path to Xenova/segformer-b2-finetuned-ade-512-512/onnx/model.onnx.
The masks and their offline equivalents are built once. The browser only needs the images.
"""
import argparse
import base64
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOM = Path(__file__).resolve().parent
IMAGES = ROOM / "images"
VIEWS = ("acceso", "comedor", "diagonal", "chimenea", "sofa", "interior", "porche", "distribuidor")
# Exclude adjoining spaces and details that a room segmentation can mistake for plaster.
EXCLUDE = {
    "acceso": [
        [(0, 0), (.033, 0), (.071, 1), (0, 1)],
        [(.971, 0), (1, 0), (1, 1), (.855, 1)],
        [(.811,.328),(.847,.310),(.846,.411),(.810,.417)],
    ],
    "interior": [
        [(.766,.279),(.860,.220),(.860,.411),(.766,.425)],
        [(.299,.350),(.351,.350),(.351,.595),(.299,.595)],
    ],
    "distribuidor": [
        [(0,.154),(.182,.157),(.244,.782),(0,.788)],
        [(.179,.157),(.597,.158),(.594,.776),(.241,.776)],
        [(.602,.180),(.906,0),(.851,.962),(.811,.987),(.593,.779)],
    ],
}
# Camera-facing top edge of the crown. Plaster below this edge belongs to the walls.
CROWN = {
    "acceso": [(0,.218),(.266,.312),(.744,.312),(1,.143)],
    "comedor": [(0,.012),(.356,.279),(.791,.276),(1,-.270)],
    "diagonal": [(0,.148),(.568,.29),(1,.264)],
    "chimenea": [(0,.063),(.062,.103),(.910,.103),(1,.050)],
    "sofa": [(0,.040),(.161,.181),(1,.173)],
    "interior": [(0,-.015),(.268,.282),(.675,.282),(1,-.020)],
}


# Fixed Neutral White joinery, traced in pixels of the indicated photographic
# reference. Cutouts preserve the glass, handles and objects in front of a door.
DOORS = {
    "distribuidor": ((478,850), [
        [(0,132),(85,134),(114,660),(0,663)],
        [(0,99),(321,108),(286,142),(84,144),(84,133),(0,131)],
        [(282,148),(431,4),(445,1),(405,833),(391,837),(281,660)],
    ], [
        [(0,181),(43,182),(52,307),(4,308)], [(0,324),(5,416),(0,416)],
        [(5,325),(53,321),(63,418),(19,419)],
        [(0,433),(10,433),(18,524),(0,524)],[(21,433),(63,432),(73,523),(28,524)],
        [(304,176),(333,151),(330,304),(305,308)],
        [(344,147),(385,107),(379,300),(342,304)],
        [(304,318),(329,316),(328,440),(302,426)],[(341,315),(379,312),(374,463),(338,444)],
        [(302,440),(327,451),(324,562),(301,538)],[(338,455),(373,472),(368,605),(334,572)],
        [(347,482),(369,485),(379,490),(395,491),(403,502),(398,516),(374,509),(351,495)],
        [(410,494),(421,493),(419,524),(408,522)],
    ]),
    "interior": ((730,487), [
        [(407,158),(491,158),(492,290),(407,290)],
        [(205,159),(265,159),(265,288),(259,289),(258,168),(213,168),(213,275),(205,272)],
    ], [
        [(420,172),(431,172),(431,201),(420,201)],[(433,172),(442,172),(442,201),(433,201)],
        [(420,204),(431,204),(431,235),(420,235)],[(433,204),(442,204),(442,235),(433,235)],
        [(420,238),(431,238),(431,268),(420,268)],[(433,238),(442,238),(442,268),(433,268)],
        [(457,172),(468,172),(468,201),(457,201)],[(470,172),(479,172),(479,201),(470,201)],
        [(457,204),(468,204),(468,235),(457,235)],[(470,204),(479,204),(479,235),(470,235)],
        [(457,238),(468,238),(468,268),(457,268)],[(470,238),(479,238),(479,268),(470,268)],
        [(407,264),(415,282),(416,291),(407,291)],
    ]),
    "chimenea": ((730,487), [
        [(17,98),(89,90),(89,296),(80,287),(65,267),(53,270),(32,302),(17,299)],
    ], [
        [(29,108),(48,106),(49,144),(29,145)],[(54,106),(74,104),(74,143),(54,144)],
        [(29,150),(49,149),(49,184),(29,185)],[(54,149),(74,148),(74,184),(54,184)],
        [(29,190),(49,189),(49,227),(29,226)],[(54,189),(74,189),(74,228),(54,227)],
        [(66,205),(84,203),(88,210),(79,215),(66,211)],
    ]),
    "acceso": ((487,730), [
        [(0,0),(17,0),(34,729),(0,729)],[(470,0),(487,0),(487,730),(417,730)],
    ], []),
}


def segment(rgb, session):
    h, w = rgb.shape[:2]

    def predict(size):
        x = cv2.resize(rgb, size, interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        x -= np.float32([.485, .456, .406])
        x /= np.float32([.229, .224, .225])
        return session.run(None, {session.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0]

    square = predict((512, 512))
    native = predict(tuple(max(32, round(n / max(h, w) * 768 / 32) * 32) for n in (w, h)))
    size = (round(w / 2), round(h / 2))
    score = np.full(size[::-1], -np.inf, np.float32)
    labels = np.zeros(size[::-1], np.uint8)
    for i, (a, b) in enumerate(zip(square, native)):
        prob = cv2.resize(a, size) + cv2.resize(b, size)
        higher = prob > score
        score[higher], labels[higher] = prob[higher], i
    return labels


def surface_map(name, rgb, labels):
    h, w = rgb.shape[:2]
    lum = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    guide = lum / 255
    blur = lambda a: cv2.boxFilter(a, -1, (15, 15))
    mean = blur(guide)
    variance = blur(guide * guide) - mean * mean
    masks = []
    for label in (0, 5, 3):  # wall, ceiling, floor
        rough = cv2.resize((labels == label).astype(np.float32), (w, h))
        avg = blur(rough)
        slope = (blur(guide * rough) - mean * avg) / (variance + .0007)
        guided = blur(slope) * guide + blur(avg - slope * mean)
        masks.append(np.clip((guided - .24) / .52, 0, 1))

    def polygon(points):
        shape = np.zeros((h, w), np.uint8)
        cv2.fillPoly(shape, [np.rint(np.array(points) * [w, h]).astype(np.int32)], 1)
        return shape

    if name in CROWN:
        plaster = np.maximum(masks[0], masks[1])
        edge = np.interp(np.arange(w) / w, *np.array(CROWN[name]).T) * h
        ceiling = np.arange(h)[:, None] < edge
        masks[:2] = [plaster * ~ceiling, plaster * ceiling]

    area = np.ones((h, w), np.uint8)
    if name == "porche":
        area = polygon([(.175,.428),(.592,.426),(.582,.662),(.170,.648)])
        # The sliding frames and the white porch chairs cross the view into the room.
        area[polygon([(.366,.428),(.386,.428),(.380,.553),(.365,.553)]) > 0] = 0
    # Only the near side of the glass belongs to this project surface.
    openings = {
        "acceso": [(.37,.26),(.644,.26),(.644,.474),(.37,.474)],
        "comedor": [(.422,.28),(.709,.28),(.709,.619),(.422,.619)],
        "diagonal": [(.704,.31),(1,.31),(1,.552),(.704,.546)],
        "sofa": [(0,.18),(.066,.22),(.066,.697),(0,.75)],
    }
    if name in openings:
        masks[2][polygon(openings[name]) > 0] = 0
    for points in EXCLUDE.get(name, []):
        area[polygon(points) > 0] = 0
    for mask in masks:
        mask *= area

    door = np.zeros((h, w), np.float32)
    if name in DOORS:
        size, panels, cutouts = DOORS[name]
        for points in panels:
            door[polygon(np.array(points) / size) > 0] = 1
        for points in cutouts:
            door[polygon(np.array(points) / size) > 0] = 0
        door = cv2.GaussianBlur(door, (3, 3), .6)
        for mask in masks:
            mask *= 1 - door

    # Low-frequency light removes the baked-in tile joints. Normalized filtering
    # excludes furniture colors while retaining the shadows at the feet of furniture.
    floor = masks[2]
    weight = cv2.GaussianBlur(floor, (0, 0), 5)
    soft = cv2.GaussianBlur(lum * floor, (0, 0), 5) / np.maximum(weight, .001)
    typical = np.median(lum[floor > .75])
    floor_light = np.clip(181 * (soft / max(typical, 1)) ** .79, 48, 225)
    paint_light = np.clip(lum + (255 - lum) * .19, 0, 255)
    stack = np.stack([*masks, door], axis=-1)
    kind = stack.argmax(axis=-1)
    opacity = stack.max(axis=-1)
    encoded = np.stack([(kind + 1) * 60, opacity * 255,
                        np.where(kind == 2, floor_light, paint_light)], axis=-1)
    encoded[opacity < 1 / 255] = 0
    return Image.fromarray(np.rint(encoded).astype(np.uint8))


def study_map(name, rgb, session):
    labels = segment(rgb, session)
    if name == "porche":
        # The room occupies only a small portion of this exterior photograph.
        # Segment the opening a second time at the same model input resolution.
        h, w = rgb.shape[:2]
        x0, x1, y0, y1 = [round(n) for n in (w*.155, w*.612, h*.416, h*.674)]
        patch = segment(rgb[y0:y1, x0:x1], session)
        labels = cv2.resize(labels, (w, h), interpolation=cv2.INTER_NEAREST)
        labels[y0:y1, x0:x1] = cv2.resize(patch, (x1-x0, y1-y0), interpolation=cv2.INTER_NEAREST)
    return surface_map(name, rgb, labels)


def write_map(out, key, image):
    path = out / f"{key}.webp"
    image.save(path, lossless=True, method=5)
    uri = "data:image/webp;base64," + base64.b64encode(path.read_bytes()).decode("ascii")
    (out / f"{key}.local.js").write_text(f'window.salonPhotoMasks["{key}"]="{uri}";\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("--only-without-poufs", action="store_true", help="Reuse the approved base maps")
    args = parser.parse_args()
    import onnxruntime as rt
    options = rt.SessionOptions()
    options.intra_op_num_threads = 4
    session = rt.InferenceSession(str(args.model), options, providers=["CPUExecutionProvider"])
    out = IMAGES / "superficies"
    out.mkdir(exist_ok=True)
    for name in VIEWS:
        src = ROOM.parents[1] / "dossier-images/current/page-65-01.png" if name == "comedor" else IMAGES / f"{name}.webp"
        rgb = np.asarray(Image.open(src).convert("RGB"))
        if not args.only_without_poufs:
            write_map(out, name, study_map(name, rgb, session))
        if name == "distribuidor":
            continue
        overlay = Image.open(IMAGES / "sin-pufs" / f"{name}.webp").convert("RGBA")
        variant = Image.fromarray(rgb)
        variant.paste(overlay, mask=overlay.getchannel("A"))
        underlying = study_map(name, np.asarray(variant), session)
        # Keep the approved surface IDs and light everywhere outside the edited area.
        # The red channel is a categorical ID and must never be alpha blended.
        base = Image.open(out / f"{name}.webp").convert("RGB")
        base.paste(underlying, mask=overlay.getchannel("A").point(lambda a: 255 if a else 0))
        write_map(out, name + "-sin", base)


if __name__ == "__main__":
    main()
