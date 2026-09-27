from dataclasses import dataclass
from decimal import Decimal
from .models import OrderIntent, Position

@dataclass(frozen=True)
class TakeProfit:
    profit_pct: Decimal
    sell_fraction: Decimal

@dataclass(frozen=True)
class SellerConfig:
    stop_loss_pct: Decimal = Decimal("0.05")
    trailing_stop_pct: Decimal = Decimal("0.05")
    take_profits: tuple[TakeProfit, ...] = (
        TakeProfit(Decimal("0.05"), Decimal("0.25")),
        TakeProfit(Decimal("0.10"), Decimal("0.25")),
        TakeProfit(Decimal("0.20"), Decimal("0.25")),
    )

class PositionSeller:
    """Deterministic seller. Fractions are percentages of the original position."""
    def __init__(self, config: SellerConfig):
        self.config = config
        self._taken: set[Decimal] = set()
        self._base_quantity: Decimal | None = None

    def reset(self) -> None:
        self._taken.clear()
        self._base_quantity = None

    def evaluate(self, position: Position, price: Decimal) -> list[OrderIntent]:
        if price <= 0 or position.quantity <= 0:
            raise ValueError("price and position quantity must be positive")
        if self._base_quantity is None:
            self._base_quantity = position.quantity
        pnl_pct = price / position.entry_price - Decimal("1")
        intents: list[OrderIntent] = []
        for tp in self.config.take_profits:
            if pnl_pct >= tp.profit_pct and tp.profit_pct not in self._taken:
                qty = self._base_quantity * tp.sell_fraction
                qty = min(qty, position.quantity)
                if qty > 0:
                    intents.append(OrderIntent(position.symbol, "SELL", qty, f"TP_{tp.profit_pct}", price))
                    self._taken.add(tp.profit_pct)
        stop = position.entry_price * (Decimal("1") - self.config.stop_loss_pct)
        trail = position.highest_price * (Decimal("1") - self.config.trailing_stop_pct)
        if price <= stop:
            intents.append(OrderIntent(position.symbol, "SELL", position.quantity, "STOP_LOSS", price))
        elif price >= position.entry_price and price <= trail and position.highest_price > position.entry_price:
            intents.append(OrderIntent(position.symbol, "SELL", position.quantity, "TRAILING_STOP", price))
        return intents
