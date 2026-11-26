#!/usr/bin/env python3
"""Fail-closed suppression registry helpers for PRIVATE SEARCH ingestion."""
from __future__ import annotations

import json
from pathlib import Path
from urllib.parse import urlsplit


def load_suppressions(path: str | None) -> dict:
    if not path:
        return {"urls": [], "domains": [], "source_ids": [], "decisions": []}
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise ValueError("suppression registry must be a JSON object")
    for key in ("urls", "domains", "source_ids"):
        values = data.get(key, [])
        if not isinstance(values, list) or any(not isinstance(value, str) or not value.strip() for value in values):
            raise ValueError("suppression registry contains an invalid " + key + " list")
    decisions = data.get("decisions", [])
    if not isinstance(decisions, list) or any(not isinstance(item, dict) for item in decisions):
        raise ValueError("suppression registry decisions must be an array of objects")
    return {**{key: data.get(key, []) for key in ("urls", "domains", "source_ids")}, "decisions": decisions}


def is_suppressed(record: dict, source_id: str, registry: dict) -> bool:
    candidates = {value for value in (record.get("url", ""), record.get("canonical_url", "")) if isinstance(value, str) and value}
    if candidates.intersection(registry.get("urls", [])) or source_id in registry.get("source_ids", []):
        return True
    for value in candidates:
        try:
            host = (urlsplit(value).hostname or "").lower().rstrip(".")
        except ValueError:
            continue
        if host and any(host == domain or host.endswith("." + domain) for domain in registry.get("domains", [])):
            return True
    return False


def add_suppression(path: str, kind: str, value: str, reason: str, ticket: str) -> None:
    if kind not in {"urls", "domains", "source_ids"} or not value.strip() or not reason.strip() or not ticket.strip():
        raise ValueError("kind, value, reason and ticket are required")
    target = Path(path)
    data = load_suppressions(path) if target.exists() else {"urls": [], "domains": [], "source_ids": [], "decisions": []}
    if value not in data[kind]:
        data[kind].append(value)
    data["decisions"].append({"kind": kind, "value": value, "reason": reason, "ticket": ticket})
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(target.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(target)
