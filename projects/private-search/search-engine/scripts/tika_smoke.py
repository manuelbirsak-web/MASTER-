#!/usr/bin/env python3
"""Generate a tiny local PDF and verify live Apache Tika text extraction."""
from __future__ import annotations

import os

from tika_client import parse_bytes


def minimal_pdf(text: str) -> bytes:
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream = f"BT /F1 18 Tf 40 100 Td ({escaped}) Tj ET".encode("ascii")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length " + str(len(stream)).encode("ascii") + b" >>\\nstream\\n" + stream + b"\\nendstream"
    ]
    output = bytearray(b"%PDF-1.4\\n")
    offsets = [0]
    for number, obj in enumerate(objects, start=1):
        offsets.append(len(output))
        output.extend(f"{number} 0 obj\\n".encode("ascii"))
        output.extend(obj + b"\\nendobj\\n")
    xref_offset = len(output)
    output.extend(f"xref\\n0 {len(objects) + 1}\\n".encode("ascii"))
    output.extend(b"0000000000 65535 f \\n")
    for offset in offsets[1:]:
        output.extend(f"{offset:010d} 00000 n \\n".encode("ascii"))
    output.extend(f"trailer\\n<< /Size {len(objects) + 1} /Root 1 0 R >>\\nstartxref\\n{xref_offset}\\n%%EOF\\n".encode("ascii"))
    return bytes(output)


def main() -> int:
    expected = "PRIVATE SEARCH TIKA SMOKE"
    endpoint = os.getenv("TIKA_URL", "http://127.0.0.1:9998")
    extracted = parse_bytes(minimal_pdf(expected), "application/pdf", endpoint, timeout=20)
    if expected not in extracted:
        raise RuntimeError("Tika did not extract the expected PDF text")
    print("PASS: live Tika extracted text from a generated local PDF.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
