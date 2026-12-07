from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal


ZERO = Decimal("0")


@dataclass(frozen=True)
class Position:
    symbol: str
    quantity: Decimal
    avg_entry: Decimal
    high_water_mark: Decimal

    def __post_init__(self) -> None:
        if self.quantity <= ZERO:
            raise ValueError("quantity must be > 0")
        if self.avg_entry <= ZERO or self.high_water_mark <= ZERO:
            raise ValueError("prices must be > 0")


@dataclass(frozen=True)
class OrderIntent:
    symbol: str
    side: str
    quantity: Decimal
    reason: str
    created_at: int

    def __post_init__(self) -> None:
        if self.side != "SELL":
            raise ValueError("only SELL intents are supported")
        if self.quantity <= ZERO:
            raise ValueError("quantity must be > 0")


@dataclass(frozen=True)
class Fill:
    symbol: str
    side: str
    quantity: Decimal
    price: Decimal
    fee: Decimal
    reason: str
    timestamp: int

    @property
    def notional(self) -> Decimal:
        return self.quantity * self.price
