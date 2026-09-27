from dataclasses import dataclass, field
from decimal import Decimal
from typing import Literal

Side = Literal["BUY", "SELL"]

@dataclass(frozen=True)
class Position:
    symbol: str
    quantity: Decimal
    entry_price: Decimal
    highest_price: Decimal

    @property
    def notional(self) -> Decimal:
        return self.quantity * self.entry_price

@dataclass(frozen=True)
class OrderIntent:
    symbol: str
    side: Side
    quantity: Decimal
    reason: str
    price_reference: Decimal

@dataclass
class TradeState:
    position: Position | None = None
    realized_pnl: Decimal = Decimal("0")
    daily_realized_pnl: Decimal = Decimal("0")
    halted: bool = False
    events: list[dict] = field(default_factory=list)
