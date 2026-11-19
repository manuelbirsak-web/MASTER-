-- Index deterministic audit-finding keys for idempotent audit runs.
create index if not exists evidence_audit_findings_key
  on public.evidence_objects(owner_id,(payload->>'finding_key'))
  where object_type='AUDIT_FINDING';
