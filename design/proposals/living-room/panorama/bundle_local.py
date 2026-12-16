"""Refresh the panorama and the projection study for file:// viewing."""
import base64
import json
from pathlib import Path


if __name__ == "__main__":
    for name in ("salon-360.jpg", "salon-fotografico.jpg"):
        source = Path(__file__).with_name(name)
        data = base64.b64encode(source.read_bytes())
        source.with_suffix(".local.js").write_bytes(
            b'window.salon360Jpeg = "data:image/jpeg;base64,' + data + b'";\n'
        )
    directory = Path(__file__).with_name("cine")
    for mask in directory.glob("*.mask.png"):
        stem = mask.name.removesuffix(".mask.png")
        images = {}
        for path in (mask, directory / f"{stem}.jpg", directory / f"{stem}-neutra.jpg"):
            media = "png" if path == mask else "jpeg"
            images[path.name] = f"data:image/{media};base64," + base64.b64encode(path.read_bytes()).decode()
        (directory / f"{stem}.local.js").write_text(
            "Object.assign(window.salonCinemaMedia, " + json.dumps(images, separators=(",", ":")) + ");\n"
        )
