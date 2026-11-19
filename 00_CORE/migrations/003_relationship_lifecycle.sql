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

-- Enforce graph integrity at the database boundary, not only in application routes.
create or replace function public.validate_relationship_edge_references()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare ref_id text;
begin
  if not exists (select 1 from public.evidence_objects where id=new.source_id and owner_id=new.owner_id) or
     not exists (select 1 from public.evidence_objects where id=new.target_id and owner_id=new.owner_id) then
    raise exception 'RELATIONSHIP_ENDPOINT_NOT_FOUND_OR_NOT_OWNED';
  end if;
  for ref_id in
    select jsonb_array_elements_text(coalesce(new.evidence_refs,'[]'::jsonb))
    union
    select jsonb_array_elements_text(coalesce(new.contradicting_evidence_refs,'[]'::jsonb))
  loop
    if not exists (select 1 from public.evidence_objects where id=ref_id and owner_id=new.owner_id) then
      raise exception 'RELATIONSHIP_EVIDENCE_REFERENCE_NOT_FOUND_OR_NOT_OWNED';
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists relationship_edge_reference_guard on public.relationship_edges;
create trigger relationship_edge_reference_guard
before insert or update on public.relationship_edges
for each row execute function public.validate_relationship_edge_references();

create or replace function public.validate_dependency_source_references()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare ref_id text;
begin
  for ref_id in
    select jsonb_array_elements_text(coalesce(new.member_source_ids,'[]'::jsonb))
    union
    select jsonb_array_elements_text(coalesce(new.origin_source_ids,'[]'::jsonb))
    union
    select jsonb_array_elements_text(coalesce(new.derivation_chain,'[]'::jsonb))
  loop
    if not exists (select 1 from public.evidence_objects where id=ref_id and owner_id=new.owner_id and object_type='SOURCE') then
      raise exception 'DEPENDENCY_SOURCE_REFERENCE_NOT_FOUND_OR_NOT_OWNED';
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists dependency_source_reference_guard on public.source_dependency_groups;
create trigger dependency_source_reference_guard
before insert or update on public.source_dependency_groups
for each row execute function public.validate_dependency_source_references();

create or replace function public.validate_conflict_evidence_references()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare ref_id text;
begin
  if new.affected_claim_id is not null and not exists (
    select 1 from public.evidence_objects where id=new.affected_claim_id and owner_id=new.owner_id and object_type='CLAIM'
  ) then
    raise exception 'CONFLICT_CLAIM_REFERENCE_NOT_FOUND_OR_NOT_OWNED';
  end if;
  for ref_id in
    select jsonb_array_elements_text(coalesce(new.position_a->'evidence_refs','[]'::jsonb))
    union
    select jsonb_array_elements_text(coalesce(new.position_b->'evidence_refs','[]'::jsonb))
    union
    select jsonb_array_elements_text(coalesce(new.resolution->'evidence_refs','[]'::jsonb))
  loop
    if not exists (select 1 from public.evidence_objects where id=ref_id and owner_id=new.owner_id) then
      raise exception 'CONFLICT_EVIDENCE_REFERENCE_NOT_FOUND_OR_NOT_OWNED';
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists conflict_evidence_reference_guard on public.research_conflicts;
create trigger conflict_evidence_reference_guard
before insert or update on public.research_conflicts
for each row execute function public.validate_conflict_evidence_references();
