# MASTER Skill Registry vNext

The executable registry is controlled by MASTER Core / ORCHESTRATOR.

Rules:
- skills are portable artifacts;
- runtime skill selection is advisory only;
- only RELEASED skills may execute;
- duplicate identities are blocked;
- every executable task must resolve at least one released Skill;
- Skill modification is not automatic;
- Skill release requires validation, CRITIC and GUARDIAN according to MASTER Core.

Implementation: master_core/skill_registry.py
