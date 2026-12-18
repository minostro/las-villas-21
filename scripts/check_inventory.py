"""Verify the asset inventory against a Git checkout with LFS objects present."""

import argparse
import csv
import hashlib
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INVENTORY = ROOT / "inventory.csv"
HEADER = ["path", "bytes", "sha256", "source", "additional_sources"]
UNRECORDED = "Repository asset, original source unrecorded"
MEDIA = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".svg", ".pdf", ".mp4", ".mov", ".webm"}


def fingerprint(name):
    path = ROOT / name
    if not path.is_file() or path.is_symlink():
        raise SystemExit(f"Missing or non-regular file: {name}")
    digest = hashlib.sha256()
    size = 0
    with path.open("rb") as stream:
        while chunk := stream.read(1024 * 1024):
            if not size and chunk.startswith(b"version https://git-lfs.github.com/spec/"):
                raise SystemExit(f"Fetch Git LFS objects before checking: {name}")
            size += len(chunk)
            digest.update(chunk)
    return [str(size), digest.hexdigest()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--update", action="store_true",
                        help="Refresh byte counts and checksums and append missing tracked media.")
    args = parser.parse_args()
    tracked = set(subprocess.check_output(
        ["git", "ls-files", "-z"], cwd=ROOT, encoding="utf-8").split("\0"))
    with INVENTORY.open(encoding="utf-8", newline="") as stream:
        lines = stream.readlines()
    reader = csv.reader(lines)
    if next(reader, None) != HEADER:
        raise SystemExit("Unexpected inventory.csv header")
    rows = {}
    for row in reader:
        if len(row) != len(HEADER) or not row[0] or row[0] not in tracked:
            raise SystemExit(f"Invalid row or untracked file at inventory.csv line {reader.line_num}")
        if row[0] in rows:
            raise SystemExit(f"Duplicate inventory path: {row[0]}")
        # Older records use CRLF, newer records LF. Keep both in place.
        ending = "\r\n" if lines[reader.line_num - 1].endswith("\r\n") else "\n"
        rows[row[0]] = row, ending

    missing = sorted(name for name in tracked - rows.keys() if Path(name).suffix.lower() in MEDIA)
    stale = []
    for name, (row, _) in rows.items():
        current = fingerprint(name)
        if row[1:3] != current:
            stale.append(name)
            row[1:3] = current
    for name in missing:
        rows[name] = [name, *fingerprint(name), UNRECORDED, ""], "\n"

    if missing or stale:
        if not args.update:
            for name in missing:
                print(f"Unlisted: {name}")
            for name in stale:
                print(f"Size or SHA-256 mismatch: {name}")
            raise SystemExit(f"{len(missing)} unlisted, {len(stale)} stale. Review before using --update.")
        with INVENTORY.open("w", encoding="utf-8", newline="") as stream:
            stream.write(lines[0])
            for row, ending in rows.values():
                csv.writer(stream, lineterminator=ending).writerow(row)
        print(f"Added {len(missing)} records, refreshed {len(stale)}. Review source notes for new records.")
    undocumented = [name for name, (row, _) in rows.items() if row[3].strip() in ("", UNRECORDED)]
    if undocumented:
        for name in undocumented:
            print(f"Missing source: {name}")
        raise SystemExit(f"Document the source of {len(undocumented)} file(s) in inventory.csv.")
    print(f"Checked {len(rows)} files.")


if __name__ == "__main__":
    main()
