from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[1]


def test_execution_continuity_controls_are_mandatory():
    config = yaml.safe_load((ROOT / "00_CORE" / "master.yaml").read_text())
    control = config["execution_control"]
    required = (
        "persistent_run_state_required",
        "requirement_register_required",
        "autonomous_workstream_decomposition",
        "continue_until_release_or_blocked",
        "progress_updates_suppressed_by_default",
        "checkpoint_and_resume_required",
        "artifact_integrity_checks_required",
        "deployment_verification_required",
        "end_to_end_smoke_tests_required",
        "retry_recovery_required",
        "no_unverified_completion_claims",
        "handoff_requires_explicit_state",
        "blocker_escalation_only_when_irreversible",
    )
    assert all(control[key] is True for key in required)


def test_execution_and_release_contracts_exist():
    assert (ROOT / "00_CORE" / "EXECUTION_CONTINUITY_CONTRACT.md").is_file()
    assert (ROOT / "00_CORE" / "RELEASE_EVIDENCE_CONTRACT.md").is_file()


def test_incident_learning_captures_2026_11_13_failure():
    incident = ROOT / "11_LEARNING" / "incidents" / "2026-11-13-premature-stop-and-artifact-integrity.md"
    text = incident.read_text()
    assert "Root causes" in text
    assert "Regression prevention" in text
    assert "binary" in text.lower()
