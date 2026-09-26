# MASTER Cross-Runtime Host Adapters

A runtime is an execution environment, not a governance authority.

The Runtime Registry accepts only RELEASED runtimes that:
- identify their provider explicitly;
- use the canonical MASTER host contract;
- cannot enable governance overrides.

Each adapter normalizes provider-specific requests into the canonical HostInvocation contract. The canonical MASTER runtime remains responsible for evidence, specification, Skill, Agent, Tool, validation, CRITIC, GUARDIAN, release, provenance, observability and controlled-learning gates.

GitHub Copilot is implemented as the first provider adapter using the same cross-runtime contract.

Hard enforcement still requires the external runtime to submit the incoming request through the governed adapter boundary.
