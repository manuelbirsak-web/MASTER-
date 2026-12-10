import json

from master_core import legal_references
from master_core.legal_references import LegalLookup, consult
from master_core.vnext_runtime import MasterOrchestrator, Specification, Task


def test_simple_task_does_not_read_register(monkeypatch):
    def unexpected(_):
        raise AssertionError("Unexpected register lookup")
    monkeypatch.setattr("master_core.vnext_runtime.consult", unexpected)
    task = Task("simple", "Write a greeting", specification=Specification("s", "1", ("greeting",), ("readable",)))
    route = MasterOrchestrator(executor=None, validator=None, critic=None).route(task)
    assert route.legal_advice is None
    assert route.constraints == ()


def test_lookup_is_targeted_and_advisory(tmp_path, monkeypatch):
    monkeypatch.setattr(legal_references, "REGISTER", tmp_path)
    topic = tmp_path / "example" / "subject"
    topic.mkdir(parents=True)
    (topic / "source.json").write_text(json.dumps({
        "title": "Synthetic test source", "source": "https://example.invalid",
        "jurisdiction": "test", "scope": "test", "origin_task": "future-test",
        "checked_on": "2026-12-11",
    }))
    (topic / "broken.json").write_text("{")
    assert not consult(LegalLookup("example", "other", "Relevant subject")).references
    assert not consult(LegalLookup("example", "subject", "")).references
    assert not consult(LegalLookup("..", "subject", "test")).references
    lookup = LegalLookup("example", "subject", "Relevant subject")
    task = Task("future-test", "Study subject", specification=Specification("s", "1", ("result",), ("readable",)), legal_lookup=lookup)
    route = MasterOrchestrator(executor=None, validator=None, critic=None).route(task)
    assert len(route.legal_advice.references) == 1
    assert route.legal_advice.unavailable
    assert route.constraints == route.unresolved_questions == ()
