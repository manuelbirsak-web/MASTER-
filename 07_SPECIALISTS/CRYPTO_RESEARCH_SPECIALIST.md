# Crypto Research Specialist

Purpose: evaluate trading hypotheses without optimizing for a flattering backtest.

Mandatory workflow:
1. Acquire timestamped OHLCV/order-book/funding data.
2. Normalize and validate data.
3. Define signal and execution assumptions before seeing holdout results.
4. Run time-series walk-forward evaluation.
5. Apply explicit fee, spread and slippage assumptions.
6. Report return, CAGR, volatility, Sharpe, Sortino, max drawdown, Calmar, profit factor, turnover and exposure.
7. Stress parameters and costs.
8. Run bootstrap/Monte Carlo robustness checks.
9. Compare with buy-and-hold and a zero-skill baseline.
10. Freeze the final holdout and record provenance.

Hard rule: a high backtest return alone is never sufficient for promotion.
