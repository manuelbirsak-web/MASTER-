from master_core import MasterOrchestrator, Status, Task, EvidenceRecord, Specification, ValidationRecord, CriticRecord


def test_crypto_capability_routes_to_crypto_specialist():
    runtime = MasterOrchestrator(
        executor=lambda state: {"ok": True},
        validator=lambda state: [ValidationRecord("R-1", "PASS", "ok", "ok", ("test",))],
        critic=lambda state: CriticRecord("PASS"),
    )
    task = Task(
        "CRYPTO-ROUTE-001",
        "governed crypto research",
        required_evidence=("E-1",),
        evidence=(EvidenceRecord("E-1", "S-1", "VERIFIED", "crypto research source"),),
        specification=Specification(
            "CRYPTO-SPEC-1",
            "0.3",
            ("R-1",),
            ("crypto research artifact is governed",),
        ),
        required_skills=("MASTER-CRYPTO-RESEARCH",),
        required_capabilities=("crypto.research",),
        required_tool_capabilities=("crypto.market_data",),
        provider_id="github-copilot",
    )
    state = runtime.run(task)
    assert state.status is Status.RELEASED
    assert state.route.selected_agents == ("MASTER-SPECIALIST-CRYPTO-RESEARCH",)
    assert "MASTER-TOOL-MARKET-DATA" in state.route.required_tools

def test_live_trade_tool_is_not_released():
    runtime = MasterOrchestrator(
        executor=lambda state: {"ok": True},
        validator=lambda state: [ValidationRecord("R-1", "PASS", "ok", "ok")],
        critic=lambda state: CriticRecord("PASS"),
    )
    task = Task(
        "CRYPTO-LIVE-BLOCK-001",
        "request live trading capability",
        required_evidence=("E-1",),
        evidence=(EvidenceRecord("E-1", "S-1", "VERIFIED", "release evidence"),),
        specification=Specification(
            "CRYPTO-LIVE-SPEC",
            "0.1",
            ("R-1",),
            ("live trading must be explicitly released",),
        ),
        required_skills=("MASTER-CRYPTO-RESEARCH",),
        required_capabilities=("crypto.research",),
        required_tool_capabilities=("crypto.spot.trade",),
    )
    try:
        runtime.run(task)
        assert False, "live trading tool must remain unavailable"
    except Exception as exc:
        assert "No released tool provides capability" in str(exc)
