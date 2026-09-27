from decimal import Decimal
from .execution import Broker
from .models import Position, TradeState
from .risk import RiskGuard
from .strategy import PositionSeller

class TradingEngine:
    def __init__(self, seller: PositionSeller, risk: RiskGuard, broker: Broker):
        if broker.live:
            raise RuntimeError("LIVE_TRADING_BLOCKED: paper-first release required")
        self.seller = seller
        self.risk = risk
        self.broker = broker
        self.state = TradeState()

    def set_position(self, position: Position) -> None:
        self.state.position = position
        self.seller.reset()

    def tick(self, price: Decimal) -> list[str]:
        if self.state.halted or self.state.position is None:
            return []
        p = self.state.position
        highest = max(p.highest_price, price)
        if highest != p.highest_price:
            self.state.position = Position(p.symbol, p.quantity, p.entry_price, highest)
            p = self.state.position
        intents = self.seller.evaluate(p, price)
        ids: list[str] = []
        sold = Decimal("0")
        for intent in intents:
            ok, reason = self.risk.approve_sell(intent.quantity, price)
            self.state.events.append({"event": "RISK_CHECK", "reason": reason, "order": intent.reason})
            if not ok:
                self.state.halted = True
                continue
            result = self.broker.submit(intent)
            self.state.events.append({"event": "ORDER", "order_id": result.order_id, "reason": result.reason})
            if result.order_id:
                ids.append(result.order_id)
                sold += intent.quantity
                if intent.reason in {"STOP_LOSS", "TRAILING_STOP"}:
                    sold = p.quantity
                    break
        remaining = max(Decimal("0"), p.quantity - sold)
        self.state.position = None if remaining == 0 else Position(p.symbol, remaining, p.entry_price, p.highest_price)
        return ids
