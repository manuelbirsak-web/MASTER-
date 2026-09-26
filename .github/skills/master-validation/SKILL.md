---
name: master-validation
description: Validate MASTER changes and prove mandatory repository gates remain intact before release.
---

# MASTER Validation Skill

Run:
1. PYTHONPATH=. python -m pytest -q
2. python -m master_core.validate_config
3. python -m master_core.validate_copilot_integration

Inspect failures, repair them, and rerun validation. Any unexecuted mandatory validation is a release blocker.