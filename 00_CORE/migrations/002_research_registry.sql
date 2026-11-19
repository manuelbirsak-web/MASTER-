-- MASTER private research registry. Apply only after the Control Center owner/auth/RLS baseline is verified.
create table if not exists public.evidence_objects (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete restrict,
  object_type text not null check (object_type in ('SOURCE','DOCUMENT','DOCUMENT_VERSION','EXCERPT','PERSON','ORGANIZATION','PLACE','EVENT','CLAIM','HYPOTHESIS','RELATIONSHIP','RESOLUTION','AUDIT_FINDING')),
  status text not null,
  constraint evidence_status_matches_type check (
    (object_type in ('SOURCE','DOCUMENT','DOCUMENT_VERSION','EXCERPT') and status in ('UNASSESSED','EXTRACTED','VERIFIED','CONFIRMED','INFERRED','UNCERTAIN','CONFLICTING','REJECTED_WITH_REASON','SUPERSEDED')) or
    (object_type in ('CLAIM','HYPOTHESIS') and status in ('DRAFT','SUPPORTED','STRONGLY_SUPPORTED','PROBABLE','POSSIBLE','CONTESTED','UNRESOLVED','REJECTED','APPROVED_FOR_PUBLICATION','SUPERSEDED')) or
    (object_type in ('PERSON','ORGANIZATION','PLACE','EVENT') and status in ('CANDIDATE','IDENTIFIED','CONFIRMED','CONTESTED','SUPERSEDED')) or
    (object_type = 'RELATIONSHIP' and status in ('CANDIDATE','SUPPORTED','STRONGLY_SUPPORTED','CONFIRMED','CONTESTED','REJECTED_WITH_REASON','SUPERSEDED')) or
    (object_type = 'RESOLUTION' and status in ('DRAFT','OPEN','RESOLVED','BLOCKED','SUPERSEDED')) or
    (object_type = 'AUDIT_FINDING' and status in ('OPEN','TRIAGED','IN_PROGRESS','BLOCKED','VERIFIED','CLOSED','SUPERSEDED'))
  ),
  label text not null,
  statement text,
  aliases jsonb not null default '[]'::jsonb check (jsonb_typeof(aliases) = 'array'),
  assessment jsonb not null default '{}'::jsonb check (jsonb_typeof(assessment) = 'object'),
  source_refs jsonb not null default '[]'::jsonb check (jsonb_typeof(source_refs) = 'array'),
  evidence_refs jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence_refs) = 'array'),
  payload jsonb not null default '{}'::jsonb,
  change_rationale text not null check (length(trim(change_rationale)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.relationship_edges (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete restrict,
  edge_type text not null check (edge_type in ('MENTIONS','SUPPORTS','CONTRADICTS','DERIVED_FROM','DUPLICATE_OF','POSSIBLE_SAME_PERSON','SAME_PERSON_AS','RELATED_TO','PARTICIPATED_IN','LOCATED_AT','OCCURRED_ON','SUPERSEDES')),
  source_id text not null,
  target_id text not null,
  status text not null check (status in ('CANDIDATE','SUPPORTED','STRONGLY_SUPPORTED','CONFIRMED','CONTESTED','REJECTED_WITH_REASON','SUPERSEDED')),
  evidence_refs jsonb not null check (jsonb_typeof(evidence_refs) = 'array' and jsonb_array_length(evidence_refs) > 0),
  rationale text not null check (length(trim(rationale)) > 0),
  change_rationale text not null check (length(trim(change_rationale)) > 0),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint relationship_not_self check (source_id <> target_id)
);

create table if not exists public.source_dependency_groups (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete restrict,
  dependency_type text not null check (dependency_type in ('COPY','TRANSCRIPTION','DERIVATIVE_INDEX','SHARED_UPSTREAM_RECORD','QUOTED_OR_REPEATED_SOURCE','UNKNOWN_DEPENDENCY')),
  member_source_ids jsonb not null check (jsonb_typeof(member_source_ids) = 'array' and jsonb_array_length(member_source_ids) > 0),
  origin_source_ids jsonb not null check (jsonb_typeof(origin_source_ids) = 'array' and jsonb_array_length(origin_source_ids) > 0),
  derivation_chain jsonb not null default '[]'::jsonb check (jsonb_typeof(derivation_chain) = 'array'),
  independence_assessment text not null check (independence_assessment in ('DEPENDENT','POTENTIALLY_DEPENDENT','INDEPENDENT','UNASSESSED')),
  rationale text not null check (length(trim(rationale)) > 0),
  change_rationale text not null check (length(trim(change_rationale)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.evidence_objects enable row level security;
alter table public.relationship_edges enable row level security;
alter table public.source_dependency_groups enable row level security;

do $$
declare t text;
begin
  foreach t in array array['evidence_objects','relationship_edges','source_dependency_groups'] loop
    execute format('drop policy if exists owner_read on public.%I', t);
    execute format('create policy owner_read on public.%I for select using (auth.uid() = owner_id)', t);
    execute format('drop policy if exists owner_insert on public.%I', t);
    execute format('create policy owner_insert on public.%I for insert with check (auth.uid() = owner_id)', t);
    execute format('drop policy if exists owner_update on public.%I', t);
    execute format('create policy owner_update on public.%I for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id)', t);
  end loop;
end $$;

create or replace function public.record_research_registry_audit()
returns trigger language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if length(trim(coalesce(new.change_rationale,''))) = 0 then
    raise exception 'RESEARCH_CHANGE_REQUIRES_RATIONALE';
  end if;
  insert into public.audit_events(owner_id,entity_type,entity_id,action,before_state,after_state,rationale,actor_user_id)
  values(new.owner_id,tg_table_name,new.id,case when tg_op='INSERT' then 'CREATED' else 'UPDATED' end,
    case when tg_op='INSERT' then null else to_jsonb(old) end,to_jsonb(new),new.change_rationale,auth.uid());
  return new;
end;
$$;

drop trigger if exists evidence_objects_audit on public.evidence_objects;
create trigger evidence_objects_audit after insert or update on public.evidence_objects
for each row execute function public.record_research_registry_audit();
drop trigger if exists relationship_edges_audit on public.relationship_edges;
create trigger relationship_edges_audit after insert or update on public.relationship_edges
for each row execute function public.record_research_registry_audit();
drop trigger if exists source_dependency_groups_audit on public.source_dependency_groups;
create trigger source_dependency_groups_audit after insert or update on public.source_dependency_groups
for each row execute function public.record_research_registry_audit();


create table if not exists public.research_conflicts (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete restrict,
  affected_claim_id text,
  conflict_statement text not null check (length(trim(conflict_statement)) > 0),
  position_a jsonb not null check (jsonb_typeof(position_a) = 'object' and jsonb_array_length(coalesce(position_a->'evidence_refs','[]'::jsonb)) > 0),
  position_b jsonb not null check (jsonb_typeof(position_b) = 'object' and jsonb_array_length(coalesce(position_b->'evidence_refs','[]'::jsonb)) > 0),
  status text not null check (status in ('OPEN','UNDER_REVIEW','RESOLVED','UNRESOLVED','BLOCKED','SUPERSEDED')),
  resolution jsonb,
  change_rationale text not null check (length(trim(change_rationale)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conflict_resolution_requires_evidence check (
    status <> 'RESOLVED' or (
      resolution is not null and
      length(trim(coalesce(resolution->>'conclusion',''))) > 0 and
      jsonb_typeof(resolution->'evidence_refs') = 'array' and
      jsonb_array_length(resolution->'evidence_refs') > 0
    )
  )
);

alter table public.research_conflicts enable row level security;
drop policy if exists owner_read on public.research_conflicts;
create policy owner_read on public.research_conflicts for select using (auth.uid() = owner_id);
drop policy if exists owner_insert on public.research_conflicts;
create policy owner_insert on public.research_conflicts for insert with check (auth.uid() = owner_id);
drop policy if exists owner_update on public.research_conflicts;
create policy owner_update on public.research_conflicts for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop trigger if exists research_conflicts_audit on public.research_conflicts;
create trigger research_conflicts_audit after insert or update on public.research_conflicts
for each row execute function public.record_research_registry_audit();
create index if not exists research_conflicts_owner_status on public.research_conflicts(owner_id,status);

grant select, insert, update on public.evidence_objects to authenticated;
grant select, insert, update on public.relationship_edges to authenticated;
grant select, insert, update on public.source_dependency_groups to authenticated;
grant select, insert, update on public.research_conflicts to authenticated;

create index if not exists evidence_objects_owner_type_status on public.evidence_objects(owner_id,object_type,status);
create index if not exists relationship_edges_owner_type_status on public.relationship_edges(owner_id,edge_type,status);
create index if not exists dependency_groups_owner_assessment on public.source_dependency_groups(owner_id,independence_assessment);
