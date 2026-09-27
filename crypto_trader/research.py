from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from math import sqrt
from statistics import mean, pstdev
from typing import Sequence


@dataclass(frozen=True)
class Bar:
    timestamp: int
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: Decimal


@dataclass(frozen=True)
class CostModel:
    fee_rate: Decimal
    half_spread_rate: Decimal
    slippage_rate: Decimal

    @property
    def one_way_cost(self) -> Decimal:
        return self.fee_rate + self.half_spread_rate + self.slippage_rate

    @property
    def round_trip_cost(self) -> Decimal:
        return Decimal("2") * self.one_way_cost


@dataclass(frozen=True)
class ResearchMetrics:
    total_return: Decimal
    max_drawdown: Decimal
    sharpe: Decimal
    sortino: Decimal
    profit_factor: Decimal
    turnover: Decimal
    trades: int


def max_drawdown(equity: Sequence[Decimal]) -> Decimal:
    if not equity:
        return Decimal("0")
    peak = equity[0]
    worst = Decimal("0")
    for value in equity:
        peak = max(peak, value)
        worst = min(worst, value / peak - Decimal("1"))
    return worst


def performance_metrics(
    period_returns: Sequence[Decimal],
    turnover: Decimal,
    trades: int,
    periods_per_year: int,
    trade_pnls: Sequence[Decimal] | None = None,
) -> ResearchMetrics:
    if periods_per_year <= 0:
        raise ValueError("periods_per_year must be > 0")
    if not period_returns:
        return ResearchMetrics(
            Decimal("0"),
            Decimal("0"),
            Decimal("0"),
            Decimal("0"),
            Decimal("0"),
            turnover,
            trades,
        )

    equity = [Decimal("1")]
    for value in period_returns:
        equity.append(equity[-1] * (Decimal("1") + value))

    avg = Decimal(str(mean(float(value) for value in period_returns)))
    sd = Decimal(str(pstdev(float(value) for value in period_returns)))
    squared_downside = [
        min(float(value), 0.0) ** 2 for value in period_returns
    ]
    downside = Decimal(
        str((sum(squared_downside) / len(period_returns)) ** 0.5)
    )

    annual_factor = Decimal(str(sqrt(periods_per_year)))
    sharpe = (avg / sd) * annual_factor if sd else Decimal("0")
    sortino = (avg / downside) * annual_factor if downside else Decimal("0")

    pnls = list(trade_pnls or ())
    gains = sum((value for value in pnls if value > 0), Decimal("0"))
    losses = -sum((value for value in pnls if value < 0), Decimal("0"))
    profit_factor = (
        gains / losses
        if losses
        else (Decimal("Infinity") if gains else Decimal("0"))
    )

    return ResearchMetrics(
        total_return=equity[-1] - Decimal("1"),
        max_drawdown=max_drawdown(equity),
        sharpe=sharpe,
        sortino=sortino,
        profit_factor=profit_factor,
        turnover=turnover,
        trades=trades,
    )


def walk_forward_splits(
    length: int,
    train: int,
    validation: int,
    test: int,
    step: int,
) -> list[tuple[range, range, range]]:
    if min(length, train, validation, test, step) <= 0:
        raise ValueError("split parameters must be positive")

    splits: list[tuple[range, range, range]] = []
    start = 0
    while start + train + validation + test <= length:
        splits.append((
            range(start, start + train),
            range(start + train, start + train + validation),
            range(
                start + train + validation,
                start + train + validation + test,
            ),
        ))
        start += step
    return splits
