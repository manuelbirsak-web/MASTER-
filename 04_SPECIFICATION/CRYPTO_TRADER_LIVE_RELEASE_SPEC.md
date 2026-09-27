# Crypto Trader Live Release Specification v0.1

## Purpose
Separate release gate for Kraken Pro live spot execution.

## Preconditions
Paper research release must already be accepted under CRYPTO_TRADER_RESEARCH_SPEC v0.3.

## Mandatory safety gates
- exchange adapter protocol conformance;
- API authentication/signature tests;
- least-privilege API key;
- no withdrawal or withdrawal-address permissions;
- secrets excluded from repository, logs, artifacts and chat;
- order reconciliation;
- duplicate-order prevention;
- partial-fill handling;
- precision/minimum-order validation;
- stale-data rejection;
- exchange outage and retry policy;
- nonce/order sequencing protection;
- restart/recovery tests;
- balance and position reconciliation;
- maximum order and daily-loss limits;
- operational kill switch;
- runtime health/watchdog;
- immutable released strategy artifact and hash;
- paper-forward evidence;
- drift monitoring;
- independent CRITIC;
- GUARDIAN;
- provenance and observability PASS.

## Permission baseline
The Kraken trading key must have only the permissions required by the released runtime. Funding and withdrawal capabilities are prohibited.

## Release semantics
Creating an API key or setting runtime configuration does not authorize live execution. Only a MASTER live-release artifact with every mandatory gate PASS may authorize order placement.

## Change control
Any strategy, risk, execution, adapter, runtime-host or credential-scope change starts a new controlled release cycle. Live execution may not self-modify.
