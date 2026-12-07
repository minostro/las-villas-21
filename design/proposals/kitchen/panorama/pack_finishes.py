"""Pack the scene's surfaces, joinery and light passes for the website and file://.

Pass files use {pano,ventana,planta}-sin-{surfaces.png,joinery.png,light.jpg}.
Both panoramas also supply {pano,ventana}-sin-backsplash.png.
For the second camera use scene.py --camera ventana. For the plans use --view planta.
"""
import base64
import json
import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
target = HERE / "acabados"
target.mkdir(exist_ok=True)
source = Path(sys.argv[1])


def data(file, mime):
    return "data:" + mime + ";base64," + base64.b64encode(file.read_bytes()).decode()


for camera in ("pano", "ventana", "planta"):
    stem = f"{camera}-sin"
    record = {}
    layers = ["surfaces", "joinery", "light"]
    if camera != "planta":
        layers.append("backsplash")
    for layer in layers:
        flat = layer != "light"
        file = target / f"{stem}-{layer}.webp"
        with Image.open(source / f"{stem}-{layer}.{'png' if flat else 'jpg'}") as img:
            img.convert("RGB").save(file, lossless=flat, quality=91, method=5)
        record[layer] = data(file, "image/webp")
    if camera == "planta":
        plan = "planta-sin-mesa.jpg"
        record["base"] = data(HERE / plan, "image/jpeg")
    (target / f"{stem}.local.js").write_text(
        "window.kitchenMaps ??= {};\nwindow.kitchenMaps[" + json.dumps(stem) + "]=" +
        json.dumps(record, separators=(",", ":")) + ";\n")
