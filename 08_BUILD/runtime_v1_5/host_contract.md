# MASTER v1.5 Host Contract

## Mandatory host behavior
1. Every non-empty incoming task is submitted to MASTER.
2. MASTER is required by default.
3. The host may only surface a result when MASTER returns RELEASE.
4. BLOCK means no governed business result may be surfaced.
5. Any bypass requires an explicit non-empty reason and provenance record.
6. Host integrations must preserve request identity, provenance and gate evidence.

## Non-claim
This contract is an integration boundary. It does not itself intercept arbitrary traffic inside an external AI product.
