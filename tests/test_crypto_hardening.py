from decimal import Decimal

import pytest

from crypto_trader import (
    InMemoryStateStore,
    LiveBrokerDisabled,
    PaperBroker,
    Position,
    PositionSeller,
    RiskConfig,
    RiskGuard,
    SellerConfig,
    SQLiteStateStore,
    TradingEngine,
)


def D(x):
    return Decimal(str(x))


def test_trigger_not_consumed_when_risk_rejects():
    state = InMemoryStateStore()
    seller = PositionSeller(SellerConfig(), state=state)
    risk = RiskGuard(RiskConfig(max_order_notional=D("1")), state=state)
    broker = PaperBroker()
    engine = TradingEngine(seller, risk, broker)
    engine.set_position(Position("BTC/EUR", D("1"), D("100"), D("100")))

    engine.tick(D("105"), 1)

    assert broker.orders == []
    assert not state.is_marked("BTC/EUR|100|TP_0.05")


def test_hwm_and_trigger_survive_restart(tmp_path):
    path = tmp_path / "state.sqlite"
    position = Position("BTC/EUR", D("1"), D("100"), D("100"))

    state1 = SQLiteStateStore(path)
    seller1 = PositionSeller(state=state1)
    intents = seller1.decisions(position, D("120"), 1)
    seller1.commit(position, next(i for i in intents if i.reason == "TP_0.05"))

    state2 = SQLiteStateStore(path)
    seller2 = PositionSeller(state=state2)
    after_restart = seller2.decisions(position, D("113"), 3)

    assert any(i.reason == "TRAILING_STOP" for i in after_restart)
    assert all(i.reason != "TP_0.05" for i in after_restart)


def test_live_broker_construction_is_blocked():
    with pytest.raises(RuntimeError, match="LIVE_TRADING_BLOCKED"):
        TradingEngine(PositionSeller(), RiskGuard(), LiveBrokerDisabled())
