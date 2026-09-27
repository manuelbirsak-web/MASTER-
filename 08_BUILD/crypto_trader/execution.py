from dataclasses import dataclass
from decimal import Decimal
from .models import OrderIntent

@dataclass(frozen=True)
class ExecutionResult:
    accepted: bool
    order_id: str | None
    reason: str

class Broker:
    live: bool = False
    def submit(self, order: OrderIntent) -> ExecutionResult:
        raise NotImplementedError

class PaperBroker(Broker):
    """No network calls. Safe default for tests and dry runs."""
    live = False
    def __init__(self):
        self.orders: list[OrderIntent] = []

    def submit(self, order: OrderIntent) -> ExecutionResult:
        self.orders.append(order)
        return ExecutionResult(True, f"PAPER-{len(self.orders):06d}", "PAPER_ACCEPTED")

class LiveBrokerDisabled(Broker):
    """Explicit fail-closed placeholder until a separately validated exchange adapter exists."""
    live = True
    def submit(self, order: OrderIntent) -> ExecutionResult:
        raise RuntimeError("LIVE_TRADING_BLOCKED: exchange adapter and MASTER live-release gate are required")
