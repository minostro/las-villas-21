"""Pack the four mesa-pano beauty, illumination and material-ID passes for disk and HTTP."""
from pathlib import Path
from base64 import b64encode
from json import dumps
from PIL import Image

directory = Path(__file__).parent
for layout in ("actual", "lateral", "madera", "vacio"):
    mask = directory / f"{layout}.mask.webp"
    with Image.open(directory / f"{layout}.mask.png") as original:
        original.convert("RGB").point(lambda x: 0 if x < 3 else 255 if x > 252 else x).save(mask, lossless=True, method=5)
    light = directory / f"{layout}.light.webp"
    with Image.open(directory / f"{layout}.light.jpg") as original:
        original.convert("L").save(light, quality=91)
    files = [directory / f"{layout}.jpg", mask, light]
    uris = ["data:image/" + ("jpeg" if f.suffix == ".jpg" else "webp") +
            ";base64," + b64encode(f.read_bytes()).decode() for f in files]
    (directory / f"{layout}.local.js").write_text(
        f"window.porchSources ??= {{}};window.porchSources[{dumps(layout)}]={dumps(uris)};\n")
