---
applyTo: "master_core/**/*.py,tests/**/*.py"
---

# MASTER Core Change Contract

Changes under master_core or tests are MASTER core changes.

Before editing:
- read the canonical runtime, host adapter, relevant registries, configuration and existing tests;
- preserve provider independence;
- identify the requirement, acceptance criteria and evidence.

After editing:
- run the full regression suite;
- run configuration validation;
- run Copilot integration validation when provider integration is affected;
- verify VALIDATION, CRITIC, GUARDIAN, RELEASE and PROVENANCE semantics;
- add or update regression tests for changed behavior.

Never satisfy a failing test by weakening a mandatory governance gate.