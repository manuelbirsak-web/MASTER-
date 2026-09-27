# Crypto Trader Specification v0.1

## Scope
MASTER-governed, spot-only position management for automatic partial profit-taking and loss protection. Version 0.1 is paper-only.

## Functional requirements
1. Never accept seed phrases or private keys.
2. Never grant withdrawal authority to the trading runtime.
3. Never open a position in v0.1; manage an explicitly supplied position only.
4. Take profit at configurable thresholds and sell configurable fractions.
5. Apply fixed stop-loss protection.
6. Apply trailing-stop protection after a positive high-water mark exists.
7. Enforce maximum order and daily-loss limits.
8. Fail closed on invalid market data, risk violations or live broker use.
9. Emit deterministic events suitable for provenance/observability.

## Release gates
Live execution is blocked until exchange adapter implementation, integration tests, security review, validation, independent CRITIC evidence and GUARDIAN approval are present. No API secret is stored in the repository.
