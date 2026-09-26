import json
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[1]

PIPELINE = [
    "DISCOVER","SOURCE","EVIDENCE","RESOLUTION","SPECIFICATION",
    "SKILL_SELECTION","ORCHESTRATION","EXECUTION","BUILD","VALIDATION",
    "CRITIC","GUARDIAN","RELEASE","PROVENANCE","OBSERVABILITY","CONTROLLED_LEARNING"
]

def test_pipeline_is_canonical():
    config = yaml.safe_load((ROOT / "00_CORE" / "master.yaml").read_text())
    assert config["pipeline"] == PIPELINE

def test_core_principles_are_locked():
    config = yaml.safe_load((ROOT / "00_CORE" / "master.yaml").read_text())
    assert all(config["principles"][k] is True for k in [
        "fail_closed","first_time_right","traceability","provenance","provider_independent"
    ])

def test_skill_selection_authority():
    data = yaml.safe_load((ROOT / "00_CORE" / "SKILL_GOVERNANCE.yaml").read_text())
    gov = data["skill_governance"]
    assert gov["skill_selection"]["controlled_by"] == "ORCHESTRATOR"
    assert gov["automatic_runtime_skill_selection"]["authority"] == "advisory_only"
    assert gov["skill_modification"]["automatic"] is False
    assert gov["runtime_override"]["prohibited"] is True

def test_canonical_schema_contains_pipeline():
    schema = json.loads((ROOT / "00_CORE" / "schemas" / "master.schema.json").read_text())
    assert schema["properties"]["pipeline"]["const"] == PIPELINE
