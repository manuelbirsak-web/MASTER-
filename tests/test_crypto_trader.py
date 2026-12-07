from decimal import Decimal
import pytest
from crypto_trader.models import Position
from crypto_trader.strategy import PositionSeller, SellerConfig
from crypto_trader.risk import RiskGuard, RiskConfig
from crypto_trader.execution import PaperBroker
from crypto_trader.engine import TradingEngine

def D(x): return Decimal(str(x))

def make_engine():
    seller = PositionSeller(SellerConfig())
    risk = RiskGuard(RiskConfig())
    broker = PaperBroker()
    engine = TradingEngine(seller, risk, broker)
    engine.set_position(Position("BTC/EUR", D("1"), D("100"), D("100")))
    return engine, broker

def test_partial_take_profits():
    engine, broker = make_engine()
    engine.tick(D("105"))
    engine.tick(D("110"))
    engine.tick(D("120"))
    assert [o.reason for o in broker.orders] == ["TP_0.05", "TP_0.10", "TP_0.20"]
    assert [o.quantity for o in broker.orders] == [D("0.25"), D("0.25"), D("0.25")]

def test_high_water_mark_trailing_stop():
    engine, broker = make_engine()
    engine.tick(D("120"))
    engine.tick(D("113"))
    assert any(o.reason == "TRAILING_STOP" for o in broker.orders)

def test_live_broker_is_blocked():
    from crypto_trader.execution import LiveBrokerDisabled
    with pytest.raises(RuntimeError, match="LIVE_TRADING_BLOCKED"):
        TradingEngine(PositionSeller(SellerConfig()), RiskGuard(RiskConfig()), LiveBrokerDisabled())

def test_risk_order_limit_fails_closed():
    risk = RiskGuard(RiskConfig(max_order_notional=D("100")))
    assert risk.approve_sell(D("2"), D("60")) == (False, "ORDER_NOTIONAL_LIMIT")

from crypto_trader.persistence import InMemoryStateStore

def test_restart_does_not_repeat_take_profit():
    state = InMemoryStateStore()
    e1, b1 = make_engine()
    e1.seller.state = state
    e1.tick(D("105"))
    assert [o.reason for o in b1.orders] == ["TP_0.05"]
    e2, b2 = make_engine()
    e2.seller.state = state
    e2.tick(D("105"))
    assert b2.orders == []
