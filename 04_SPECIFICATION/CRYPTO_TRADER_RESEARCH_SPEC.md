# Crypto Trader Research Specification v0.2

## Objective
Identify a robust, cost-aware spot trading process through reproducible research. "Best" is not defined as highest historical return; a candidate must survive out-of-sample, walk-forward, cost, drawdown and robustness gates.

## Evidence hierarchy
1. Reproducible live/forward results with public ledger and executable methodology.
2. Peer-reviewed or academic real-data studies with transaction costs.
3. Reproducible public research repositories with code/data.
4. Backtests with realistic costs and no look-ahead.
5. Unverified personal claims are evidence of a hypothesis only.

## Candidate families
- Trend following / momentum.
- Volatility breakout.
- Mean reversion.
- Volatility-scaled position sizing.
- Cross-exchange arbitrage (future multi-venue phase).
- Funding/carry (excluded from v0.1 spot-only execution).
- Market making (future phase; requires inventory and execution modelling).
- ML forecasting with cost-aware trade thresholds.
- Regime-adaptive ensemble combining independent signals.

## Anti-overfitting gates
- Time-ordered train/validation/test splits.
- Walk-forward refitting.
- Parameter perturbation / stability testing.
- Fee + spread + slippage model.
- Bootstrap confidence intervals.
- Monte Carlo trade-sequence stress.
- Regime segmentation.
- No optimization on the final holdout.
- No selection using future information.

## Release rule
A strategy is eligible for paper trading only when every mandatory research gate passes. Live trading remains separately blocked by MASTER until adapter, security, CRITIC and GUARDIAN gates pass.
