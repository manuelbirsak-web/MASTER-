"""Source-to-subject binding and evidence-backed claim controls.

This module is a reusable gate. It is not a release gate until the canonical
runtime/host adapter invokes it and its result is included in GUARDIAN evidence.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from enum import Enum
import hashlib
import re
from typing import Iterable, Mapping


class SourceTruthBlocked(RuntimeError):
    """Raised when a source or claim cannot be safely released."""


class SubjectRelation(str, Enum):
    DIRECT_SUBJECT = "direct_subject"
    SPOUSE_REFERENCE = "spouse_reference"
    CONTEXTUAL_MENTION = "contextual_mention"
    UNRELATED = "unrelated"
    UNRESOLVED = "unresolved"


class ClaimStatus(str, Enum):
    FEIT = "FEIT"
    AFLEIDING = "AFLEIDING"
    HYPOTHESE = "HYPOTHESE"
    ONBEKEND = "ONBEKEND"


@dataclass(frozen=True)
class SourceRecord:
    source_id: str
    uri: str
    original_filename: str
    size_bytes: int
    mime_type: str
    sha256: str
    relation: SubjectRelation
    locator: str
    relation_rationale: str
    decoded: bool = False
    visually_inspected: bool = False
    semantic_match: bool = False
    width: int | None = None
    height: int | None = None
    page_count: int | None = None

    def validate_integrity_metadata(self) -> None:
        if not all((self.source_id.strip(), self.uri.strip(), self.original_filename.strip())):
            raise SourceTruthBlocked("Source identity and exact URI are mandatory.")
        if self.size_bytes <= 0:
            raise SourceTruthBlocked("Source byte size must be positive.")
        if not re.fullmatch(r"[0-9a-fA-F]{64}", self.sha256):
            raise SourceTruthBlocked("A valid SHA-256 digest is mandatory.")
        if not self.mime_type.strip():
            raise SourceTruthBlocked("MIME type is mandatory.")
        if self.mime_type.startswith("image/") and (not self.width or not self.height):
            raise SourceTruthBlocked("Image dimensions are mandatory.")
        if self.mime_type == "application/pdf" and not self.page_count:
            raise SourceTruthBlocked("PDF page count is mandatory.")

    def assert_primary_displayable(self) -> None:
        self.validate_integrity_metadata()
        if self.relation not in {SubjectRelation.DIRECT_SUBJECT, SubjectRelation.SPOUSE_REFERENCE}:
            raise SourceTruthBlocked(f"Subject relation cannot be displayed as primary evidence: {self.relation.value}")
        if not self.locator.strip() or not self.relation_rationale.strip():
            raise SourceTruthBlocked("Primary display requires a source locator and relation rationale.")
        if not (self.decoded and self.visually_inspected and self.semantic_match):
            raise SourceTruthBlocked("Primary display blocked: decode, visual inspection and semantic match must all pass.")


@dataclass(frozen=True)
class ExecutionEvent:
    run_id: str
    event_id: str
    action: str
    status: str
    evidence_ref: str
    timestamp: str


@dataclass(frozen=True)
class ClaimRecord:
    claim_id: str
    text: str
    status: ClaimStatus
    evidence_ids: tuple[str, ...] = ()
    locator: str = ""
    method: str = ""
    reviewer: str = ""
    timestamp: str = ""
    action: str | None = None
    run_id: str | None = None


_ACTION_VERBS = {
    "opened", "read", "checked", "inspected", "searched",
    "tested", "saved", "deployed", "published", "verified",
}


def validate_claim(claim: ClaimRecord, *, sources: Mapping[str, SourceRecord],
                   events: Iterable[ExecutionEvent]) -> None:
    if not claim.claim_id.strip() or not claim.text.strip():
        raise SourceTruthBlocked("Claim ID and exact claim text are mandatory.")
    if claim.status == ClaimStatus.ONBEKEND:
        if claim.evidence_ids:
            raise SourceTruthBlocked("ONBEKEND claims must not be represented as evidence-backed facts.")
        return
    if not claim.evidence_ids:
        raise SourceTruthBlocked("A factual or inferred claim requires at least one evidence source.")
    missing = [source_id for source_id in claim.evidence_ids if source_id not in sources]
    if missing:
        raise SourceTruthBlocked(f"Claim references unknown sources: {missing}")
    if not claim.locator.strip() or not claim.method.strip():
        raise SourceTruthBlocked("Claim requires an exact source locator and inspection/transcription method.")
    if not claim.reviewer.strip() or not claim.timestamp.strip():
        raise SourceTruthBlocked("Claim requires reviewer identity and timestamp.")
    try:
        datetime.fromisoformat(claim.timestamp.replace("Z", "+00:00"))
    except ValueError as exc:
        raise SourceTruthBlocked("Claim timestamp must be ISO-8601.") from exc
    if claim.action:
        if claim.action not in _ACTION_VERBS or not claim.run_id:
            raise SourceTruthBlocked("Action claim must use a governed action and current run_id.")
        matching = [e for e in events if e.run_id == claim.run_id and e.action == claim.action and e.status == "PASS" and e.evidence_ref]
        if not matching:
            raise SourceTruthBlocked(f"No successful current-run event supports action claim: {claim.action}")


def verify_bytes(data: bytes, source: SourceRecord) -> str:
    """Verify actual bytes, signature, size and digest; never trust the filename."""
    source.validate_integrity_metadata()
    if len(data) != source.size_bytes:
        raise SourceTruthBlocked("Actual byte size differs from the source registry.")
    signatures = {
        "image/jpeg": (b"\\xff\\xd8\\xff",),
        "image/png": (b"\\x89PNG\\r\\n\\x1a\\n",),
        "application/pdf": (b"%PDF-",),
    }
    expected_signatures = signatures.get(source.mime_type)
    if expected_signatures is None:
        raise SourceTruthBlocked(f"No governed signature validator for MIME type: {source.mime_type}")
    if not any(data.startswith(signature) for signature in expected_signatures):
        raise SourceTruthBlocked("Actual bytes do not match the declared MIME signature.")
    digest = hashlib.sha256(data).hexdigest()
    if digest.lower() != source.sha256.lower():
        raise SourceTruthBlocked("Actual SHA-256 differs from the source registry.")
    return digest
