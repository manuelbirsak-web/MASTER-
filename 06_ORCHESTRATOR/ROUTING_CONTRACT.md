# Orchestrator Routing Contract

The Orchestrator must produce a structured route before execution.

Required route fields:
- task_id
- objective
- constraints
- required_evidence
- unresolved_questions
- selected_skills
- selected_agents
- required_tools
- execution_plan
- validation_plan
- critic_required
- guardian_required
- release_conditions

Skill selection is controlled by ORCHESTRATOR. Runtime suggestions are advisory only.

If the route cannot be constructed safely, status = BLOCKED.
