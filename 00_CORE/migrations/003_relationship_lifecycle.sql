-- Relationship lifecycle fields. Existing audit trigger captures immutable before/after snapshots.
alter table public.relationship_edges
  add column if not exists contradicting_evidence_refs jsonb not null default '[]'::jsonb
    check (jsonb_typeof(contradicting_evidence_refs) = 'array'),
  add column if not exists rejection_reason text,
  add column if not exists valid_from date,
  add column if not exists valid_to date;

alter table public.relationship_edges
  add constraint relationship_contested_requires_counter_evidence
    check (status <> 'CONTESTED' or jsonb_array_length(contradicting_evidence_refs) > 0),
  add constraint relationship_rejected_requires_reason
    check (status <> 'REJECTED_WITH_REASON' or length(trim(coalesce(rejection_reason,''))) > 0),
  add constraint relationship_validity_order
    check (valid_from is null or valid_to is null or valid_to >= valid_from);

create index if not exists relationship_edges_owner_status_updated
  on public.relationship_edges(owner_id,status,updated_at desc);
