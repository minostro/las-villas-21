"""Pack the living-room finish masks and the matching file:// resources.

Run scene.py with --finish-mask for each camera and furniture variant first.
"""
import base64
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

DIRECTORY = Path(__file__).with_name("estudio")


def data_url(path, media):
    return "data:" + media + ";base64," + base64.b64encode(path.read_bytes()).decode()


def package(photo):
    mask = photo.with_suffix(".mask.png")
    surfaces = photo.with_suffix(".webp")
    if mask.exists():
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
        mask.unlink()
    record = {"image": data_url(photo, "image/jpeg"), "mask": data_url(surfaces, "image/webp")}
    photo.with_suffix(".local.js").write_text(
        "window.salonStudyMedia ??= {};\nwindow.salonStudyMedia[" + json.dumps(photo.stem)
        + "] = " + json.dumps(record, separators=(",", ":")) + ";\n"
    )


if __name__ == "__main__":
    for camera in ("umbral", "corredera", "planta"):
        for layout in ("con", "sin"):
            package(DIRECTORY / f"{camera}-{layout}.jpg")
