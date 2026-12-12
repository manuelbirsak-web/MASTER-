# MASTER v1.5 Host Integration

This directory is the provider-independent host integration reference.

## Contract

Incoming task -> MASTER Host Gateway -> SOURCE -> EVIDENCE -> SPECIFICATION ->
ORCHESTRATION -> EXECUTION -> VALIDATION -> CRITIC -> GUARDIAN -> RELEASE/BLOCK.

Default behavior is enforced. Bypass is explicit and traceable. Missing evidence,
specification, validation, CRITIC, or GUARDIAN execution cannot produce RELEASE.

This adapter defines the host boundary; it does not claim to intercept arbitrary
messages inside an external AI product unless that product actually invokes this gateway.
