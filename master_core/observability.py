"""Machine-readable observability contract for MASTER vNext."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any, Mapping, Sequence


class ObservabilityContractBlocked(RuntimeError):
    """Raised when run telemetry cannot be considered structurally trustworthy."""


CANONICAL_STAGES: tuple[str, ...] = (
    "DISCOVER", "SOURCE", "SOURCE_TRUTH", "EVIDENCE", "RESOLUTION", "SPECIFICATION",
    "SKILL_SELECTION", "ORCHESTRATION", "EXECUTION", "BUILD",
    "VALIDATION", "CRITIC", "GUARDIAN", "RELEASE", "PROVENANCE",
    "OBSERVABILITY", "CONTROLLED_LEARNING",
)


@dataclass(frozen=True)
class ObservabilityEvent:
    timestamp: str
    stage: str
    status: str
    data: Mapping[str, Any]


class ObservabilityContract:
    contract_id = "MASTER-OBSERVABILITY"
    version = "1.0.0"

    def validate(self, events: Sequence[Mapping[str, Any]]) -> None:
        if not events:
            raise ObservabilityContractBlocked("observability_events_missing")
        indexes = {stage: i for i, stage in enumerate(CANONICAL_STAGES)}
        seen: list[int] = []
        for event in events:
            stage = str(event.get("stage", ""))
            status = str(event.get("status", ""))
            timestamp = str(event.get("timestamp", ""))
            if stage not in indexes:
                raise ObservabilityContractBlocked(f"unknown_stage:{stage}")
            if not timestamp:
                raise ObservabilityContractBlocked(f"timestamp_missing:{stage}")
            try:
                datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
            except ValueError as exc:
                raise ObservabilityContractBlocked(
                    f"timestamp_invalid:{stage}"
                ) from exc
            if not status:
                raise ObservabilityContractBlocked(f"status_missing:{stage}")
            seen.append(indexes[stage])

        if seen != sorted(seen):
            raise ObservabilityContractBlocked("pipeline_event_order_invalid")

        first_seen = tuple(dict.fromkeys(event["stage"] for event in events))
        required_prefix = ("DISCOVER", "SOURCE", "EVIDENCE", "RESOLUTION",
                           "SPECIFICATION", "SKILL_SELECTION", "ORCHESTRATION",
                           "EXECUTION", "BUILD", "VALIDATION", "CRITIC", "GUARDIAN",
                           "RELEASE", "PROVENANCE")
        if not set(required_prefix).issubset(first_seen):
            missing = tuple(stage for stage in required_prefix if stage not in first_seen)
            raise ObservabilityContractBlocked(f"mandatory_event_missing:{missing}")

        release_events = [e for e in events if e.get("stage") == "RELEASE"]
        if release_events and any(e.get("status") == "PASS" for e in release_events):
            provenance_pass = any(
                e.get("stage") == "PROVENANCE" and e.get("status") == "PASS"
                for e in events
            )
            if not provenance_pass:
                raise ObservabilityContractBlocked("release_without_provenance_pass")


def validate_observability(events: Sequence[Mapping[str, Any]]) -> None:
    ObservabilityContract().validate(events)
