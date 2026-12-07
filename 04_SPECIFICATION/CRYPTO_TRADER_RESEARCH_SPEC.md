# Crypto Trader Research Specification v0.3

## Objective

Identify a robust, cost-aware cryptocurrency spot trading process through reproducible research.

"Best" is not a release criterion. A candidate is eligible only if its evidence survives predefined out-of-sample, multiple-testing, execution-cost, drawdown, robustness and reproducibility gates.

## Scope

Phase 1 is spot only:
- no margin;
- no futures;
- no leverage;
- no withdrawals;
- no autonomous live self-modification.

The research engine may test multiple strategy families, but the live runtime may execute only one immutable, released strategy artifact at a time.

## Evidence hierarchy

1. Reproducible live/forward evidence with complete ledger, methodology and independently inspectable execution record.
2. Peer-reviewed or academic real-data studies with realistic transaction costs.
3. Reproducible public research with executable code/data.
4. Backtests with realistic costs and no look-ahead.
5. Unverified personal claims: hypothesis evidence only.

Verifiable is not synonymous with profitable; historical profitability is not evidence of future profitability by itself.

## Candidate families

- trend following / time-series momentum;
- volatility breakout;
- mean reversion;
- volatility-scaled position sizing;
- regime-adaptive combinations;
- ML forecasting only when the prediction target, training boundary and trade threshold are fully specified.

Excluded from Phase 1 execution:
- cross-exchange arbitrage;
- funding/carry;
- market making;
- leverage/margin/futures.

These may be researched separately only after their execution and risk models are specified.

## Point-in-time data requirements

Every experiment must record:
- source;
- download timestamp;
- dataset hash;
- timezone;
- bar interval;
- symbol mapping;
- listing start/end;
- trading availability;
- liquidity filter;
- handling of missing candles and no-trade periods;
- exchange outages or source gaps.

The universe must not use future listing status or future survivorship information.

## Execution model

Backtests must model the same economic convention throughout:
- order side determines bid/ask direction;
- half-spread is charged once per side;
- slippage is charged once per side;
- fee rate is charged on executed notional;
- execution price, spread and slippage are not double-counted;
- minimum order size, price precision and quantity precision are respected;
- partial fills and rejected/cancelled orders are represented where relevant;
- turnover and trade-level P&L are recorded separately.

Venue/account fee assumptions must be versioned with the experiment and stressed upward.

## Statistical validation

Mandatory:
1. Time-ordered train / validation / test split.
2. Walk-forward evaluation.
3. Purged combinatorial cross-validation where label/holding overlap could leak information, with purge and embargo matched to the prediction/holding horizon.
4. Probability of Backtest Overfitting (PBO) or an explicitly documented equivalent multiple-selection analysis.
5. Deflated/Probabilistic Sharpe analysis where applicable.
6. Superior Predictive Ability / Reality Check style multiple-model testing where applicable.
7. Parameter perturbation and stability analysis.
8. Regime robustness.
9. Cost stress.
10. Bootstrap / Monte Carlo trade-sequence stress.
11. Minimum track-record / statistical-power assessment.
12. Frozen final holdout accessed once.

CPCV, PBO, DSR/PSR and SPA are decision-support statistics, not guarantees of future performance.

## Benchmarking

Every promoted candidate must be compared against:
- buy-and-hold for the same investable universe;
- a zero-skill/no-trade baseline;
- a cash benchmark where relevant.

Risk reduction by holding cash is not treated as alpha.

## Multiple testing

The experiment manifest must record:
- number of candidate families;
- parameter combinations;
- model variants;
- transformations/features;
- validation windows;
- selection rules.

No candidate may be promoted solely because it is the highest historical scorer among a large search set.

## Holdout rule

The final holdout is frozen before selection.

After first access:
- no tuning;
- no parameter changes;
- no data-window changes;
- no feature changes.

If a candidate fails the frozen holdout, it returns to research as a new experiment and the previous holdout result remains part of provenance.

## Acceptance criteria for paper release

All mandatory gates must PASS:
- data integrity;
- point-in-time universe;
- realistic execution costs;
- trade-level ledger;
- walk-forward;
- purged/CPCV where applicable;
- multiple-testing control;
- parameter robustness;
- regime robustness;
- cost stress;
- Monte Carlo/bootstrap;
- benchmark comparison;
- frozen holdout;
- independent replication;
- reproducible artifact and manifest;
- CRITIC;
- GUARDIAN.

Failure of any critical gate blocks paper release.

## Live release separation

Paper release does not imply live release.

Live release requires a separate MASTER specification and evidence for:
- exchange adapter correctness;
- API permission minimization;
- credential/secret handling;
- order reconciliation;
- duplicate-order prevention;
- stale-data handling;
- exchange outage handling;
- process restart recovery;
- kill switches;
- position/balance reconciliation;
- paper-forward evidence;
- drift monitoring;
- independent CRITIC;
- GUARDIAN approval.

The live strategy artifact is immutable during execution. Improvements require a new research experiment, new artifact hash, validation, CRITIC, GUARDIAN and provenance.

## Hard rule

NO EDGE -> NO TRADE.

A blocked or rejected candidate is a valid research outcome. It must not be silently retuned until it passes.
