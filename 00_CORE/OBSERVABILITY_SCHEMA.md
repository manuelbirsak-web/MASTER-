# MASTER Observability

Every governed execution should emit structured events containing:
- run_id
- task_id
- stage
- status
- timestamp
- actor/component
- input references
- output references
- gate result
- provenance references
- error/critical-failure data when applicable

Observability is evidence about execution, not authority to change governance.

Metrics may be used for controlled learning but never to weaken release gates.
