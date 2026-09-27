"""Compatibility entry point for the canonical crypto research package.

The implementation lives in crypto_trader.research at repository root.
This path remains importable for existing MASTER build tooling.
"""
from crypto_trader.research import (
    Bar,
    CostModel,
    ResearchMetrics,
    max_drawdown,
    performance_metrics,
    walk_forward_splits,
)

__all__ = [
    "Bar",
    "CostModel",
    "ResearchMetrics",
    "max_drawdown",
    "performance_metrics",
    "walk_forward_splits",
]
