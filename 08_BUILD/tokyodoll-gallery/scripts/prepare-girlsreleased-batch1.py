#!/usr/bin/env python3
"""Verify and unpack the reviewed GirlsReleased Batch 1 payload for every build."""
import hashlib
import json
import lzma
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
COMPRESSED = DATA / "girlsreleased-batch1.json.xz"
OUTPUT = DATA / "girlsreleased-batch1.json"
EXPECTED_SIZE = 71788
EXPECTED_SHA256 = "f2784058e9e0720607a4a30c294b38fa45935da7ba1ea1abb66740f6c2cc32b3"


def main() -> None:
    if not COMPRESSED.is_file():
        # Keep older/local development checkouts buildable. The release validator
        # enforces the reviewed batch once the compressed asset is present.
        return

    payload = COMPRESSED.read_bytes()
    if len(payload) != EXPECTED_SIZE:
        raise SystemExit(f"GirlsReleased payload size mismatch: {len(payload)} != {EXPECTED_SIZE}")
    digest = hashlib.sha256(payload).hexdigest()
    if digest != EXPECTED_SHA256:
        raise SystemExit(f"GirlsReleased payload SHA-256 mismatch: {digest}")

    try:
        document_bytes = lzma.decompress(payload)
        document = json.loads(document_bytes)
    except (lzma.LZMAError, json.JSONDecodeError) as error:
        raise SystemExit(f"GirlsReleased compressed payload is invalid: {error}") from error

    sets = document.get("sets", [])
    photo_ids = [photo[0] for _, _, _, photos in sets for photo in photos]
    set_ids = [row[0] for row in sets]
    valid = (
        document.get("schemaVersion") == 1
        and document.get("sourceId") == "girlsreleased-tokyodoll"
        and document.get("site") == "tokyodoll.tv"
        and document.get("setCount") == 72
        and len(sets) == 72
        and len(set(set_ids)) == 72
        and document.get("photoReferenceCount") == 12503
        and len(photo_ids) == 12503
        and len(set(photo_ids)) == 12503
    )
    if not valid:
        raise SystemExit("GirlsReleased payload failed the 72-set / 12,503-unique-photo schema check.")

    OUTPUT.write_bytes(document_bytes)
    print(f"Verified and unpacked GirlsReleased Batch 1: {len(sets)} sets, {len(photo_ids)} photos.")


if __name__ == "__main__":
    main()
