import pytest

from master_core.observability import (
    ObservabilityContract,
    ObservabilityContractBlocked,
)


def _events():
    stages = (
        "DISCOVER", "SOURCE", "EVIDENCE", "RESOLUTION", "SPECIFICATION",
        "SKILL_SELECTION", "ORCHESTRATION", "EXECUTION", "BUILD",
        "VALIDATION", "CRITIC", "GUARDIAN", "RELEASE", "PROVENANCE",
    )
    return [
        {"timestamp": "2026-09-26T10:00:00+00:00", "stage": stage, "status": "PASS"}
        for stage in stages
    ]


def test_valid_observability_sequence_passes():
    ObservabilityContract().validate(_events())


def test_observability_blocks_out_of_order_stage():
    events = _events()
    events[8], events[9] = events[9], events[8]
    with pytest.raises(ObservabilityContractBlocked, match="pipeline_event_order_invalid"):
        ObservabilityContract().validate(events)


def test_observability_blocks_release_without_provenance_pass():
    events = _events()
    events[-1]["status"] = "BLOCKED"
    with pytest.raises(ObservabilityContractBlocked, match="release_without_provenance_pass"):
        ObservabilityContract().validate(events)


def test_observability_blocks_invalid_timestamp():
    events = _events()
    events[0]["timestamp"] = "not-a-time"
    with pytest.raises(ObservabilityContractBlocked, match="timestamp_invalid"):
        ObservabilityContract().validate(events)


def test_observability_blocks_missing_mandatory_stage():
    events = [e for e in _events() if e["stage"] != "CRITIC"]
    with pytest.raises(ObservabilityContractBlocked, match="mandatory_event_missing"):
        ObservabilityContract().validate(events)
