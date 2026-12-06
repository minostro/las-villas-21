"""Pack the four mesa-pano beauty, illumination and material-ID passes for disk and HTTP."""
from pathlib import Path
from base64 import b64encode
from json import dumps
from PIL import Image

directory = Path(__file__).parent
for layout in ("actual", "lateral", "madera", "vacio"):
    # Keep packed passes when regenerating only the paint masks or tile lighting.
    for role in ("mask", "paint", "light"):
        source = directory / f"{layout}.{role}.{'jpg' if role == 'light' else 'png'}"
        if not source.exists():
            continue
        with Image.open(source) as original:
            destination = directory / f"{layout}.{role}.webp"
            if role == "light":
                original.convert("L").save(destination, quality=91)
            else:
                original.convert("RGB").point(lambda x: 0 if x < 3 else 255 if x > 252 else x).save(destination, lossless=True, method=5)
    files = [directory / (layout + ext) for ext in (".jpg", ".mask.webp", ".light.webp", ".paint.webp")]
    uris = ["data:image/" + ("jpeg" if f.suffix == ".jpg" else "webp") +
            ";base64," + b64encode(f.read_bytes()).decode() for f in files]
    (directory / f"{layout}.local.js").write_text(
        f"window.porchSources ??= {{}};window.porchSources[{dumps(layout)}]={dumps(uris)};\n")
