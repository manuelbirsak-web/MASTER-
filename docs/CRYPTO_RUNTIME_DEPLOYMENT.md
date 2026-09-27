# MASTER Crypto Trader runtime deployment

## Supported boundary

The repository is currently prepared for paper execution. Live order placement remains blocked.

Recommended runtime shape:
- Linux host;
- Docker;
- persistent volume for SQLite state;
- automatic restart;
- UTC clock;
- outbound HTTPS only;
- no inbound public port;
- separate secret store.

The host must keep state persistent across process restarts. The SQLite store is designed for this first single-process deployment stage.

## Secrets

Never put a Kraken API secret in:
- Git;
- repository files;
- Docker images;
- issue or pull-request comments;
- application logs;
- ChatGPT messages.

The eventual live runtime should receive credentials only from the host secret store.

## Operational controls

The live design must add:
- watchdog/health status;
- stale-data kill switch;
- exchange outage handling;
- order reconciliation;
- duplicate-order protection;
- persisted strategy/artifact hash;
- explicit emergency stop;
- drift monitoring.

## Current live boundary

A Kraken API key can be created before deployment, but creating or storing a key does not authorize live trading. MASTER live release is a separate gate.
