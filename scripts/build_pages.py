"""Build the public Villa 21 website into an empty output directory."""

import json
import shutil
import subprocess
import sys
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
HOUSE = ROOT / "design/proposals/house"
KITCHEN = ROOT / "design/proposals/kitchen/selector"
WALKS = ROOT / "site/walkthroughs"
WEB_TYPES = {".html", ".css", ".js", ".svg", ".jpg", ".jpeg", ".png", ".webp", ".avif"}


class Links(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = page
        self.files = []
        self.scripts = []
        self.feed(page.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        for attr, value in attrs:
            if attr not in ("href", "src", "poster") or not value:
                continue
            url = urlsplit(value)
            if url.scheme or url.netloc or not url.path:
                continue
            path = unquote(url.path)
            file = ((ROOT / path[1:]) if path.startswith("/") else self.page.parent / path).resolve()
            self.files.append(file)
            if tag == "script" and attr == "src":
                self.scripts.append(file)


def public_files():
    files = {ROOT / "index.html", HOUSE / "index.html", ROOT / "design/dossiers/villa-21-current.pdf",
             ROOT / "plans/dimensioned-floor-plans.jpg"}
    # These directories contain the browser UI and its dynamically selected materials and views.
    for index in (ROOT / "design/proposals").rglob("index.html"):
        for file in index.parent.rglob("*"):
            if file.suffix.lower() not in WEB_TYPES or "offline" in file.parts or file.name.endswith(".local.js"):
                continue
            # The kitchen uses the per-surface catalog subdirectories. The flat bundles are obsolete.
            if file.parent != KITCHEN / "catalogo":
                files.add(file)
    for file in (ROOT / "site/angle-index").rglob("*"):
        if file.suffix.lower() in WEB_TYPES:
            files.add(file)
    files.add(KITCHEN / "formas/repeticiones.json")
    files.add(HOUSE / "floor-model/vendor/three-LICENSE.txt")

    # Read the same JS data as the site. Paths in the catalog are repository-relative.
    data_scripts = [file for file in Links(HOUSE / "index.html").scripts
                    if file.parent == HOUSE / "rooms" or file.name == "room-guide.js"
                    or file.name.startswith("camara-") or file == KITCHEN / "formas.js"]
    dynamic = subprocess.check_output(
        ["node", ROOT / "scripts/pages_assets.cjs", *(file.relative_to(ROOT) for file in data_scripts)], text=True)
    for link in json.loads(dynamic):
        url = urlsplit(link)
        if not url.scheme and not url.netloc and url.path:
            files.add(ROOT / unquote(url.path))

    # Follow the static links recursively, including evidence images and PDFs outside the UI.
    checked = set()
    while pages := {p for p in files - checked if p.suffix == ".html"}:
        for page in pages:
            for file in Links(page).files:
                if file != WALKS:  # Its directory index is generated below.
                    files.add(file / "index.html" if file.is_dir() else file)
            checked.add(page)
    return files


def build(output):
    output.mkdir(parents=True, exist_ok=True)
    if any(output.iterdir()):
        raise ValueError(f"Expected an empty output directory: {output}")
    files = public_files()
    for file in sorted(files):
        relative = file.resolve().relative_to(ROOT)
        if not file.is_file():
            raise FileNotFoundError(f"Missing website asset: {relative}")
        if file.suffix == ".mp4":
            with file.open("rb") as stream:
                if stream.read(80).startswith(b"version https://git-lfs.github.com/spec/"):
                    raise ValueError(f"Download Git LFS objects before building: {relative}")
        target = output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(file, target)

    # Static hosting has no directory listing for the angle index's no-JavaScript video link.
    walks = output / WALKS.relative_to(ROOT)
    links = [f'<li><a href="{quote(p.name)}">{escape(p.name)}</a></li>' for p in sorted(walks.glob("*.mp4"))]
    listing = walks / "index.html"
    listing.write_text('<!doctype html><html lang="es"><meta charset="utf-8"><title>Vídeos de Villa 21</title>'
                       '<h1>Vídeos de Villa 21</h1><ul>\n' + "\n".join(links) + '\n</ul></html>\n', encoding="utf-8")
    # Generate the static room directory against the finished package, without adding media.
    subprocess.run(["node", ROOT / "scripts/build_resources.cjs", output], check=True)
    packaged = [p for p in output.rglob("*") if p.is_file()]
    size = sum(p.stat().st_size for p in packaged)
    if size > 1_000_000_000:
        raise ValueError(f"Site exceeds the GitHub Pages 1 GB limit: {size:,} bytes")
    print(f"Packaged {len(packaged)} files ({size:,} bytes)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python3 scripts/build_pages.py OUTPUT_DIRECTORY")
    build(Path(sys.argv[1]).resolve())
