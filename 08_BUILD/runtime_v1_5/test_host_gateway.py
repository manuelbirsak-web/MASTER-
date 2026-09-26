import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from host_gateway import MasterHostGateway

def test_normal_task_is_enforced_and_released():
    g=MasterHostGateway(lambda out,ctx: out == "done", lambda out,ctx: True)
    r=g.invoke("do it", lambda t: "done", evidence={"source":"test"}, specification={"required":True})
    assert r.status == "RELEASE"
    assert r.provenance["master_required"] is True
    assert any(e["stage"]=="GUARDIAN" and e["status"]=="PASS" for e in r.events)

def test_missing_critic_blocks():
    g=MasterHostGateway(lambda out,ctx: True)
    r=g.invoke("do it", lambda t: "done", evidence={}, specification={})
    assert r.status == "BLOCK"
    assert r.critical_failures == ["CRITIC_NOT_EXECUTED"]

def test_execution_failure_blocks():
    g=MasterHostGateway(lambda out,ctx: True, lambda out,ctx: True)
    r=g.invoke("do it", lambda t: (_ for _ in ()).throw(RuntimeError("boom")), evidence={}, specification={})
    assert r.status == "BLOCK"
    assert r.critical_failures == ["EXECUTION_FAILED"]

def test_empty_task_blocks():
    g=MasterHostGateway(lambda out,ctx: True, lambda out,ctx: True)
    r=g.invoke(" ", lambda t: "done", evidence={}, specification={})
    assert r.status == "BLOCK"
    assert r.critical_failures == ["EMPTY_TASK"]

def test_bypass_is_explicit_and_traceable():
    g=MasterHostGateway(lambda out,ctx: True, lambda out,ctx: True)
    r=g.invoke("do it", lambda t: "done", evidence={}, specification={}, bypass_reason="explicit integration test")
    assert r.status == "RELEASE"
    assert r.provenance["enforcement_mode"] == "BYPASS"
    assert any(e["stage"]=="BYPASS_REASON_RECORDED" for e in r.events)
