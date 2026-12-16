"""Pack the living-room finish masks and the matching file:// resources.

Run scene.py with --finish-mask for each view and furniture variant.
Use --paint-mask and --neutral-light for each of the four panoramic views.
"""
import base64
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

DIRECTORY = Path(__file__).with_name("estudio")


def data_url(path, media):
    return "data:" + media + ";base64," + base64.b64encode(path.read_bytes()).decode()


def gallery(directory):
    """Convert Blender coverage and illumination to the gallery shader's channels."""
    import numpy as np
    for mask in sorted(directory.glob("*.mask.png")):
        key = mask.name.removesuffix(".mask.png")
        photo = directory / (key + ".jpg")
        with Image.open(mask) as raw, Image.open(photo) as source:
            planes = np.asarray(raw.convert("RGB"))
            light = source.convert("L")
            # Soften old joints on the floor, keeping the plaster shading sharp.
            smooth = light.filter(ImageFilter.GaussianBlur(3))
            surface = np.choose(planes.argmax(axis=2), [180, 50, 120])
            result = np.stack((surface, planes.max(axis=2),
                               np.where(surface==180, smooth, light)), axis=-1)
            target = photo.with_suffix(".webp")
            Image.fromarray(result.astype("uint8")).save(target, lossless=True, method=5)
        photo.with_suffix(".local.js").write_text(
            "window.salonPhotoMasks[" + json.dumps(key) + "] = " +
            json.dumps(data_url(target, "image/webp")) + ";\n"
        )
        mask.unlink()


def package(photo, geometry=None):
    # Both lighting studies use identical geometry. Recompute the blue shading
    # channel against the corresponding panorama when reusing the tile masks.
    mask = geometry.with_suffix(".webp") if geometry else photo.with_suffix(".mask.png")
    surfaces = photo.with_suffix(".webp")
    if geometry or mask.exists():
        with Image.open(mask) as raw, Image.open(photo) as original:
            width = min(original.width, 3072)
            size = (width, round(original.height * width / original.width))
            red, green, _ = raw.convert("RGB").resize(size, Image.Resampling.LANCZOS).split()
            # Average only pixels on the same surface. This removes old tile
            # joints without bleeding the colours of furniture into the floor.
            red = red.point(lambda p: 0 if p < 3 else p)
            green = green.point(lambda p: 0 if p < 3 else p)
            coverage = ImageChops.lighter(red, green)
            blur = ImageFilter.GaussianBlur(width / 600)
            lum = original.convert("L").resize(size, Image.Resampling.LANCZOS)
            numerator = ImageChops.multiply(lum, coverage).filter(blur)
            denominator = coverage.filter(blur)
            light = Image.frombytes("L", size, bytes(
                min(255, round(n * 255 / d)) if d else 0
                for n, d in zip(numerator.tobytes(), denominator.tobytes())
            ))
            Image.merge("RGB", (red, green, light)).save(surfaces, lossless=True, method=5)
        if not geometry:
            mask.unlink()
    record = {"image": data_url(photo, "image/jpeg"), "mask": data_url(surfaces, "image/webp")}
    if not photo.stem.startswith("planta-"):
        raw_paint = photo.with_suffix(".paint.png")
        paint = (geometry or photo).with_suffix(".paint.webp")
        if raw_paint.exists():
            with Image.open(raw_paint) as raw:
                # The flat pass is antialiased. Strip dithering from solid interiors.
                coverage = [0 if x < 3 else 255 if x > 252 else x for x in range(256)]
                raw.convert("RGB").point(coverage * 3).save(paint, lossless=True, method=6)
            raw_paint.unlink()
        record["paint"] = data_url(paint, "image/webp")
    photo.with_suffix(".local.js").write_text(
        "window.salonStudyMedia ??= {};\nwindow.salonStudyMedia[" + json.dumps(photo.stem)
        + "] = " + json.dumps(record, separators=(",", ":")) + ";\n"
    )


if __name__ == "__main__":
    gallery(DIRECTORY.parent / "vistas")
    for camera in ("umbral", "corredera", "planta"):
        for layout in ("con", "sin"):
            geometry = DIRECTORY / f"{camera}-{layout}.jpg"
            package(geometry)
            daylight = DIRECTORY / f"{camera}-{layout}-neutra.jpg"
            if camera != "planta" and daylight.is_file():
                package(daylight, geometry)
