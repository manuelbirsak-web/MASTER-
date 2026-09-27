from decimal import Decimal
from .execution import PaperBroker
from .engine import TradingEngine
from .risk import RiskGuard, RiskConfig
from .strategy import PositionSeller, SellerConfig
from .models import Position


def main() -> None:
    engine = TradingEngine(PositionSeller(SellerConfig()), RiskGuard(RiskConfig()), PaperBroker())
    engine.set_position(Position("BTC/EUR", Decimal("1"), Decimal("100"), Decimal("100")))
    for price in (Decimal("105"), Decimal("110"), Decimal("120"), Decimal("113")):
        print(price, engine.tick(price))

if __name__ == "__main__":
    main()
