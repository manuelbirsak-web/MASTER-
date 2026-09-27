from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class RiskConfig:
    max_order_notional: Decimal = Decimal("1000")
    max_daily_loss: Decimal = Decimal("100")

    def __post_init__(self) -> None:
        if self.max_order_notional <= 0 or self.max_daily_loss <= 0:
            raise ValueError("risk limits must be > 0")


class RiskGuard:
    def __init__(self, config: RiskConfig | None = None) -> None:
        self.config = config or RiskConfig()
        self.realized_pnl_today = Decimal("0")

    def reset_day(self) -> None:
        self.realized_pnl_today = Decimal("0")

    def record_realized_pnl(self, pnl: Decimal) -> None:
        self.realized_pnl_today += pnl

    def approve_sell(
        self,
        quantity: Decimal,
        price: Decimal,
    ) -> tuple[bool, str]:
        if quantity <= 0 or price <= 0:
            return False, "INVALID_ORDER"
        if quantity * price > self.config.max_order_notional:
            return False, "ORDER_NOTIONAL_LIMIT"
        if self.realized_pnl_today <= -self.config.max_daily_loss:
            return False, "DAILY_LOSS_LIMIT"
        return True, "APPROVED"
