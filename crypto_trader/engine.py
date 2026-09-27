from __future__ import annotations

from decimal import Decimal

from .execution import LiveBrokerDisabled, PaperBroker, Quote
from .models import Fill, Position
from .risk import RiskGuard
from .strategy import PositionSeller


class TradingEngine:
    def __init__(
        self,
        seller: PositionSeller,
        risk: RiskGuard,
        broker: PaperBroker | LiveBrokerDisabled,
    ) -> None:
        if isinstance(broker, LiveBrokerDisabled):
            raise RuntimeError("LIVE_TRADING_BLOCKED")
        self.seller = seller
        self.risk = risk
        self.broker = broker
        self.position: Position | None = None
        self.last_rejection: str | None = None

    def set_position(self, position: Position) -> None:
        self.position = position

    def tick(self, price: Decimal, timestamp: int = 0) -> list[Fill]:
        if self.position is None:
            return []

        quote = Quote(price, price, timestamp)
        fills: list[Fill] = []
        for intent in self.seller.decisions(self.position, price, timestamp):
            approved, reason = self.risk.approve_sell(intent.quantity, price)
            if not approved:
                self.last_rejection = reason
                continue
            fill = self.broker.execute(intent, quote)
            fills.append(fill)
            pnl = (fill.price - self.position.avg_entry) * fill.quantity - fill.fee
            self.risk.record_realized_pnl(pnl)
        return fills
