from __future__ import annotations

from datetime import datetime, timezone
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

    @staticmethod
    def _day_key(timestamp: int) -> str:
        if timestamp > 0:
            return datetime.fromtimestamp(
                timestamp, tz=timezone.utc
            ).date().isoformat()
        return datetime.now(timezone.utc).date().isoformat()

    def tick(self, price: Decimal, timestamp: int = 0) -> list[Fill]:
        if self.position is None:
            return []

        quote = Quote(price, price, timestamp)
        fills: list[Fill] = []
        intents = self.seller.decisions(self.position, price, timestamp)
        for intent in intents:
            approved, reason = self.risk.approve_sell(
                intent.quantity,
                price,
                self._day_key(timestamp),
            )
            if not approved:
                self.last_rejection = reason
                continue

            try:
                fill = self.broker.execute(intent, quote)
            except Exception:
                # Do not commit the trigger when execution did not return a fill.
                raise

            fills.append(fill)
            self.seller.commit(self.position, intent)
            pnl = (
                (fill.price - self.position.avg_entry) * fill.quantity
                - fill.fee
            )
            self.risk.record_realized_pnl(
                pnl,
                self._day_key(fill.timestamp),
            )
        return fills
