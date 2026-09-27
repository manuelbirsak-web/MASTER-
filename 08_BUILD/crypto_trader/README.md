# MASTER Crypto Trader — v0.1 paper-first

Purpose: deterministic position management for automatic partial profit-taking and loss protection.

## Current release boundary

This implementation is **paper-only**. Live exchange execution is deliberately blocked until a separate exchange adapter, security review, validation suite, CRITIC and GUARDIAN release are completed.

Default seller policy:
- +5%: sell 25%
- +10%: sell 25%
- +20%: sell 25%
- remaining 25% is managed by trailing/stop logic
- stop-loss: -5%
- trailing stop: 5% from the highest observed price

Risk defaults:
- maximum position notional: €250 equivalent
- maximum order notional: €100 equivalent
- maximum daily realized loss: €25 equivalent

These are configuration defaults, not performance claims.

## Security invariants

- No seed phrase or private key is accepted by this package.
- No withdrawal permission is required.
- Live trading is fail-closed.
- The engine cannot open positions; it only manages an already supplied position.
- A broker marked live cannot be passed to the engine.
