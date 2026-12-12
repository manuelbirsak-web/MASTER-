"""Read advisory sources for one topic named by the orchestrator."""
from dataclasses import dataclass
from datetime import date
import json
from pathlib import Path
import re
from urllib.parse import urlsplit


REGISTER = Path(__file__).resolve().parents[1] / "MASTER" / "wet en regelgeving"
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


@dataclass(frozen=True)
class LegalLookup:
    category: str
    topic: str
    reason: str


@dataclass(frozen=True)
class LegalReference:
    title: str
    source: str
    jurisdiction: str
    scope: str
    origin_task: str
    checked_on: str


@dataclass(frozen=True)
class LegalAdvice:
    references: tuple[LegalReference, ...] = ()
    unavailable: bool = False


def read_reference(path: Path) -> LegalReference:
    record = LegalReference(**json.loads(path.read_text(encoding="utf-8")))
    if not all(isinstance(value, str) and value.strip() for value in vars(record).values()):
        raise ValueError("Every reference field requires text")
    url = urlsplit(record.source)
    if url.scheme not in {"http", "https"} or not url.hostname:
        raise ValueError("Expected a source URL")
    date.fromisoformat(record.checked_on)
    return record


def consult(lookup: LegalLookup) -> LegalAdvice:
    if not isinstance(lookup, LegalLookup) or not isinstance(lookup.reason, str) or not lookup.reason.strip():
        return LegalAdvice()
    if not all(isinstance(part, str) and SLUG.fullmatch(part) for part in (lookup.category, lookup.topic)):
        return LegalAdvice()

    category = REGISTER / lookup.category
    topic = category / lookup.topic
    records = []
    unavailable = False
    try:
        if REGISTER.is_symlink() or category.is_symlink() or topic.is_symlink():
            return LegalAdvice(unavailable=True)
        for path in sorted(topic.iterdir()):
            if path.suffix != ".json":
                continue
            if path.is_symlink() or not path.is_file():
                unavailable = True
                continue
            try:
                records.append(read_reference(path))
            except (OSError, ValueError, TypeError, RecursionError):
                unavailable = True
    except FileNotFoundError:
        pass  # The register starts empty. Most topics will have no entries.
    except OSError:
        unavailable = True
    return LegalAdvice(tuple(records), unavailable)
