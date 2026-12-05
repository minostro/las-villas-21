"""Run after rendering salon-360.jpg to refresh the texture for file:// viewing."""
import base64
from pathlib import Path


if __name__ == "__main__":
    for name in ("salon-360.jpg", "salon-fotografico.jpg"):
        source = Path(__file__).with_name(name)
        data = base64.b64encode(source.read_bytes())
        source.with_suffix(".local.js").write_bytes(
            b'window.salon360Jpeg = "data:image/jpeg;base64,' + data + b'";\n'
        )
