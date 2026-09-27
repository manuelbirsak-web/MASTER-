from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from math import sqrt
from statistics import mean, pstdev
from typing import Iterable, Sequence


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
    fee_rate: Decimal = Decimal("0.001")
    spread_rate: Decimal = Decimal("0.0005")
    slippage_rate: Decimal = Decimal("0.0005")

    @property
    def round_trip_cost(self) -> Decimal:
        return (self.fee_rate * 2) + (self.spread_rate * 2) + (self.slippage_rate * 2)


@dataclass(frozen=True)
class ResearchMetrics:
    total_return: Decimal
    max_drawdown: Decimal
    sharpe: Decimal
    sortino: Decimal
    profit_factor: Decimal
    turnover: Decimal
    trades: int


@dataclass(frozen=True)
class Signal:
    target_exposure: Decimal


def _safe_decimal(value: Decimal | int | float | str) -> Decimal:
    return value if isinstance(value, Decimal) else Decimal(str(value))


def sma(values: Sequence[Decimal], period: int) -> Decimal:
    if period <= 0 or len(values) < period:
        raise ValueError("insufficient values for SMA")
    return sum(values[-period:]) / Decimal(period)


def volatility(values: Sequence[Decimal], period: int) -> Decimal:
    if period <= 1 or len(values) < period:
        raise ValueError("insufficient values for volatility")
    returns = [values[i] / values[i - 1] - Decimal("1") for i in range(len(values) - period + 1, len(values))]
    return _safe_decimal(pstdev(float(r) for r in returns))


class TrendSignal:
    def __init__(self, fast: int = 20, slow: int = 100):
        if fast <= 0 or slow <= fast:
            raise ValueError("require 0 < fast < slow")
        self.fast, self.slow = fast, slow

    def signal(self, closes: Sequence[Decimal]) -> Signal:
        if len(closes) < self.slow:
            return Signal(Decimal("0"))
        return Signal(Decimal("1") if sma(closes, self.fast) > sma(closes, self.slow) else Decimal("0"))


class MeanReversionSignal:
    def __init__(self, period: int = 20, entry_z: Decimal = Decimal("2")):
        if period <= 1 or entry_z <= 0:
            raise ValueError("invalid mean reversion configuration")
        self.period, self.entry_z = period, entry_z

    def signal(self, closes: Sequence[Decimal]) -> Signal:
        if len(closes) < self.period:
            return Signal(Decimal("0"))
        window = closes[-self.period:]
        avg = sum(window) / Decimal(self.period)
        sd = _safe_decimal(pstdev(float(x) for x in window))
        if sd == 0:
            return Signal(Decimal("0"))
        z = (closes[-1] - avg) / sd
        return Signal(Decimal("1") if z <= -self.entry_z else Decimal("0"))


class VolatilityBreakoutSignal:
    def __init__(self, lookback: int = 20):
        if lookback <= 1:
            raise ValueError("lookback must exceed 1")
        self.lookback = lookback

    def signal(self, highs: Sequence[Decimal], closes: Sequence[Decimal]) -> Signal:
        if len(highs) <= self.lookback:
            return Signal(Decimal("0"))
        prior_high = max(highs[-self.lookback - 1:-1])
        return Signal(Decimal("1") if closes[-1] > prior_high else Decimal("0"))


def apply_execution_cost(gross_return: Decimal, turnover: Decimal, costs: CostModel) -> Decimal:
    return gross_return - (turnover * costs.fee_rate) - (turnover * costs.spread_rate) - (turnover * costs.slippage_rate)


def max_drawdown(equity: Sequence[Decimal]) -> Decimal:
    if not equity:
        return Decimal("0")
    peak = equity[0]
    worst = Decimal("0")
    for value in equity:
        peak = max(peak, value)
        drawdown = value / peak - Decimal("1")
        worst = min(worst, drawdown)
    return worst


def performance_metrics(period_returns: Sequence[Decimal], turnover: Decimal, trades: int) -> ResearchMetrics:
    if not period_returns:
        return ResearchMetrics(Decimal("0"), Decimal("0"), Decimal("0"), Decimal("0"), Decimal("0"), turnover, trades)

    equity = [Decimal("1")]
    for r in period_returns:
        equity.append(equity[-1] * (Decimal("1") + r))

    avg = _safe_decimal(mean(float(r) for r in period_returns))
    sd = _safe_decimal(pstdev(float(r) for r in period_returns))
    downside = [float(r) for r in period_returns if r < 0]
    downside_sd = _safe_decimal(pstdev(downside)) if len(downside) > 1 else Decimal("0")

    gains = sum((r for r in period_returns if r > 0), Decimal("0"))
    losses = -sum((r for r in period_returns if r < 0), Decimal("0"))

    sharpe = (avg / sd) * _safe_decimal(sqrt(365)) if sd else Decimal("0")
    sortino = (avg / downside_sd) * _safe_decimal(sqrt(365)) if downside_sd else Decimal("0")

    return ResearchMetrics(
        total_return=equity[-1] - Decimal("1"),
        max_drawdown=max_drawdown(equity),
        sharpe=sharpe,
        sortino=sortino,
        profit_factor=(gains / losses) if losses else Decimal("0"),
        turnover=turnover,
        trades=trades,
    )


def walk_forward_splits(length: int, train: int, validation: int, test: int, step: int) -> list[tuple[range, range, range]]:
    if min(length, train, validation, test, step) <= 0:
        raise ValueError("split parameters must be positive")
    splits = []
    start = 0
    while start + train + validation + test <= length:
        a = range(start, start + train)
        b = range(start + train, start + train + validation)
        c = range(start + train + validation, start + train + validation + test)
        splits.append((a, b, c))
        start += step
    return splits
