from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal

from .models import Fill, OrderIntent


@dataclass(frozen=True)
class Quote:
    bid: Decimal
    ask: Decimal
    timestamp: int

    def __post_init__(self) -> None:
        if self.bid <= 0 or self.ask <= 0 or self.ask < self.bid:
            raise ValueError("invalid quote")

    @property
    def mid(self) -> Decimal:
        return (self.bid + self.ask) / Decimal("2")


@dataclass(frozen=True)
class PaperExecutionConfig:
    fee_rate: Decimal = Decimal("0.008")
    slippage_rate: Decimal = Decimal("0.0005")
    fill_fraction: Decimal = Decimal("1")

    def __post_init__(self) -> None:
        if self.fee_rate < 0 or self.slippage_rate < 0:
            raise ValueError("cost rates must be >= 0")
        if not (Decimal("0") < self.fill_fraction <= Decimal("1")):
            raise ValueError("fill_fraction must be in (0, 1]")


class PaperBroker:
    def __init__(self, config: PaperExecutionConfig | None = None) -> None:
        self.config = config or PaperExecutionConfig()
        self.fills: list[Fill] = []
        self.orders: list[Fill] = []

    def execute(self, order: OrderIntent, quote: Quote) -> Fill:
        if order.side != "SELL":
            raise ValueError("paper broker only supports SELL")

        quantity = order.quantity * self.config.fill_fraction
        execution_price = quote.bid * (Decimal("1") - self.config.slippage_rate)
        fee = quantity * execution_price * self.config.fee_rate
        fill = Fill(
            order.symbol,
            order.side,
            quantity,
            execution_price,
            fee,
            order.reason,
            quote.timestamp,
        )
        self.fills.append(fill)
        self.orders.append(fill)
        return fill


class LiveBrokerDisabled:
    def execute(self, order: OrderIntent, quote: Quote | None = None) -> Fill:
        raise RuntimeError("LIVE_TRADING_BLOCKED")
