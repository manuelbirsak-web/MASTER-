from dataclasses import dataclass
from decimal import Decimal

@dataclass(frozen=True)
class RiskConfig:
    max_position_notional: Decimal = Decimal("250")
    max_daily_loss: Decimal = Decimal("25")
    max_order_notional: Decimal = Decimal("100")

class RiskGuard:
    def __init__(self, config: RiskConfig):
        self.config = config

    def approve_sell(self, quantity: Decimal, price: Decimal) -> tuple[bool, str]:
        notional = quantity * price
        if quantity <= 0 or price <= 0:
            return False, "INVALID_ORDER"
        if notional > self.config.max_order_notional:
            return False, "ORDER_NOTIONAL_LIMIT"
        return True, "OK"

    def approve_new_position(self, notional: Decimal, daily_pnl: Decimal) -> tuple[bool, str]:
        if daily_pnl <= -self.config.max_daily_loss:
            return False, "DAILY_LOSS_LIMIT"
        if notional > self.config.max_position_notional:
            return False, "POSITION_NOTIONAL_LIMIT"
        return True, "OK"
