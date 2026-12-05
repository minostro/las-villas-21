"""Refresh the file:// textures from the kitchen JPEGs."""
import base64
from pathlib import Path


if __name__ == "__main__":
    for name in (
        "cocina-360", "cocina-sin-mesa", "cocina-fotografica", "cocina-fotografica-sin-mesa",
        "cocina-sin-mesa-ventana", "cocina-fotografica-sin-mesa-ventana"
    ):
        source = Path(__file__).with_name(name + ".jpg")
        source.with_suffix(".local.js").write_bytes(
            b'window.cocina360Jpeg = "data:image/jpeg;base64,' + base64.b64encode(source.read_bytes()) + b'";\n'
        )
