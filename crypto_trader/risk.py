from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal

from .persistence import InMemoryStateStore, StateStore


@dataclass(frozen=True)
class RiskConfig:
    max_order_notional: Decimal = Decimal("1000")
    max_daily_loss: Decimal = Decimal("100")

    def __post_init__(self) -> None:
        if self.max_order_notional <= 0 or self.max_daily_loss <= 0:
            raise ValueError("risk limits must be > 0")


class RiskGuard:
    def __init__(
        self,
        config: RiskConfig | None = None,
        state: StateStore | None = None,
    ) -> None:
        self.config = config or RiskConfig()
        self.state = state or InMemoryStateStore()
        self._day_key = self._today_key()
        self.realized_pnl_today = self._load_day_pnl()

    @staticmethod
    def _today_key() -> str:
        return datetime.now(timezone.utc).date().isoformat()

    def _pnl_key(self, day_key: str) -> str:
        return f"RISK_REALIZED_PNL|{day_key}"

    def _load_day_pnl(self) -> Decimal:
        stored = self.state.get_value(self._pnl_key(self._day_key))
        return Decimal(stored) if stored is not None else Decimal("0")

    def _ensure_current_day(self, day_key: str | None = None) -> None:
        current = day_key or self._today_key()
        if current != self._day_key:
            self._day_key = current
            self.realized_pnl_today = self._load_day_pnl()

    def reset_day(self) -> None:
        self._day_key = self._today_key()
        self.realized_pnl_today = Decimal("0")
        self.state.set_value(self._pnl_key(self._day_key), "0")

    def record_realized_pnl(
        self,
        pnl: Decimal,
        day_key: str | None = None,
    ) -> None:
        self._ensure_current_day(day_key)
        self.realized_pnl_today += pnl
        self.state.set_value(
            self._pnl_key(self._day_key),
            str(self.realized_pnl_today),
        )

    def approve_sell(
        self,
        quantity: Decimal,
        price: Decimal,
        day_key: str | None = None,
    ) -> tuple[bool, str]:
        self._ensure_current_day(day_key)
        if quantity <= 0 or price <= 0:
            return False, "INVALID_ORDER"
        if quantity * price > self.config.max_order_notional:
            return False, "ORDER_NOTIONAL_LIMIT"
        if self.realized_pnl_today <= -self.config.max_daily_loss:
            return False, "DAILY_LOSS_LIMIT"
        return True, "APPROVED"
