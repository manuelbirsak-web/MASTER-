#!/usr/bin/env python3
"""Record a source suppression decision with an auditable ticket and reason."""
import argparse
from suppression import add_suppression


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", required=True)
    parser.add_argument("--kind", choices=("urls", "domains", "source_ids"), required=True)
    parser.add_argument("--value", required=True)
    parser.add_argument("--reason", required=True)
    parser.add_argument("--ticket", required=True)
    args = parser.parse_args()
    add_suppression(args.registry, args.kind, args.value, args.reason, args.ticket)
    print("Suppression recorded. Re-run ingestion with --suppression-file and apply index deletion before declaring takedown complete.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
