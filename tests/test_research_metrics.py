from decimal import Decimal

from crypto_trader.research import performance_metrics


def D(x):
    return Decimal(str(x))


def test_sharpe_uses_declared_periodicity():
    returns = [D("0.01"), D("-0.004"), D("0.008")]

    daily = performance_metrics(
        returns, D("0"), 0, periods_per_year=365, trade_pnls=[]
    )
    hourly = performance_metrics(
        returns, D("0"), 0, periods_per_year=8760, trade_pnls=[]
    )

    assert hourly.sharpe > daily.sharpe


def test_profit_factor_uses_trade_level_pnl():
    result = performance_metrics(
        [D("0.01"), D("-0.005")],
        D("1"),
        2,
        periods_per_year=365,
        trade_pnls=[D("10"), D("-4")],
    )

    assert result.profit_factor == D("2.5")
