from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal

from .models import OrderIntent, Position
from .persistence import InMemoryStateStore, StateStore


@dataclass(frozen=True)
class SellerConfig:
    tp_levels: tuple[Decimal, ...] = (
        Decimal("0.05"),
        Decimal("0.10"),
        Decimal("0.20"),
    )
    tp_fraction: Decimal = Decimal("0.25")
    trailing_stop_pct: Decimal = Decimal("0.05")

    def __post_init__(self) -> None:
        if not self.tp_levels or tuple(sorted(self.tp_levels)) != self.tp_levels:
            raise ValueError("tp_levels must be positive and sorted")
        if any(level <= 0 for level in self.tp_levels):
            raise ValueError("tp_levels must be positive")
        if not (Decimal("0") < self.tp_fraction <= Decimal("1")):
            raise ValueError("tp_fraction must be in (0, 1]")
        if not (Decimal("0") < self.trailing_stop_pct < Decimal("1")):
            raise ValueError("trailing_stop_pct must be in (0, 1)")


class PositionSeller:
    """Deterministic sell ladder with persisted trigger idempotency and HWM."""

    def __init__(
        self,
        config: SellerConfig | None = None,
        state: StateStore | None = None,
    ) -> None:
        self.config = config or SellerConfig()
        self.state = state or InMemoryStateStore()
        self._high_water: dict[str, Decimal] = {}

    def _key(self, position: Position, reason: str) -> str:
        return f"{position.symbol}|{position.avg_entry}|{reason}"

    def _hwm_key(self, position: Position) -> str:
        return f"HWM|{position.symbol}|{position.avg_entry}"

    def _load_high_water(self, position: Position) -> Decimal:
        stored = self.state.get_value(self._hwm_key(position))
        if stored is not None:
            return max(position.high_water_mark, Decimal(stored))
        return max(
            position.high_water_mark,
            self._high_water.get(position.symbol, position.high_water_mark),
        )

    def decisions(
        self,
        position: Position,
        price: Decimal,
        timestamp: int,
    ) -> list[OrderIntent]:
        if price <= 0:
            raise ValueError("price must be > 0")

        high = max(self._load_high_water(position), price)
        self._high_water[position.symbol] = high
        self.state.set_value(self._hwm_key(position), str(high))
        pnl = price / position.avg_entry - Decimal("1")

        orders: list[OrderIntent] = []
        for level in self.config.tp_levels:
            reason = f"TP_{level}"
            if pnl >= level and not self.state.is_marked(self._key(position, reason)):
                orders.append(
                    OrderIntent(
                        position.symbol,
                        "SELL",
                        position.quantity * self.config.tp_fraction,
                        reason,
                        timestamp,
                    )
                )

        remaining = Decimal("1") - (
            self.config.tp_fraction * Decimal(len(self.config.tp_levels))
        )
        if remaining > 0:
            trail_price = high * (Decimal("1") - self.config.trailing_stop_pct)
            if (
                price <= trail_price
                and not self.state.is_marked(
                    self._key(position, "TRAILING_STOP")
                )
            ):
                orders.append(
                    OrderIntent(
                        position.symbol,
                        "SELL",
                        position.quantity * remaining,
                        "TRAILING_STOP",
                        timestamp,
                    )
                )
        return orders

    def commit(self, position: Position, intent: OrderIntent) -> None:
        self.state.mark_once(self._key(position, intent.reason))
