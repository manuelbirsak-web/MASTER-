-- Durable, deduplicated reassessment queue. Relevance is explicitly unassessed until a reviewer triages it.
create table if not exists public.reassessment_queue (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  trigger_type text not null check (trigger_type in ('EVIDENCE_ADDED','UNRESOLVED_ITEM_REGISTERED','CONFLICT_OPENED','RELATIONSHIP_CONTESTED')),
  trigger_id text not null,
  target_type text not null check (target_type in ('CLAIM','HYPOTHESIS','RELATIONSHIP','CONFLICT')),
  target_id text not null,
  reason text not null check (length(trim(reason)) > 0),
  relevance_status text not null default 'UNASSESSED' check (relevance_status in ('UNASSESSED','RELEVANT','NOT_RELEVANT')),
  status text not null default 'OPEN' check (status in ('OPEN','TRIAGED','IN_PROGRESS','REASSESSED','NOT_RELEVANT','BLOCKED')),
  reviewer_note text,
  reviewed_evidence_refs jsonb not null default '[]'::jsonb check (jsonb_typeof(reviewed_evidence_refs) = 'array'),
  change_rationale text not null check (length(trim(change_rationale)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id,trigger_type,trigger_id,target_type,target_id)
);
alter table public.reassessment_queue enable row level security;
drop policy if exists owner_read on public.reassessment_queue;
create policy owner_read on public.reassessment_queue for select using (auth.uid() = owner_id);
drop policy if exists owner_insert on public.reassessment_queue;
create policy owner_insert on public.reassessment_queue for insert with check (auth.uid() = owner_id);
drop policy if exists owner_update on public.reassessment_queue;
create policy owner_update on public.reassessment_queue for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
grant select,insert,update on public.reassessment_queue to authenticated;
create index if not exists reassessment_queue_owner_status on public.reassessment_queue(owner_id,status,created_at desc);
create index if not exists reassessment_queue_target on public.reassessment_queue(owner_id,target_type,target_id);

create or replace function public.enqueue_unresolved_research_item(p_owner uuid,p_trigger_type text,p_trigger_id text,p_target_type text,p_target_id text,p_reason text)
returns void language sql
set search_path = public, pg_temp
as $$
  insert into public.reassessment_queue(owner_id,trigger_type,trigger_id,target_type,target_id,reason,change_rationale)
  values(p_owner,p_trigger_type,p_trigger_id,p_target_type,p_target_id,p_reason,'Automatically queued by a research-registry event; relevance requires human review.')
  on conflict(owner_id,trigger_type,trigger_id,target_type,target_id) do nothing;
$$;

create or replace function public.queue_reassessment_after_evidence_change()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare item record;
begin
  if new.object_type in ('CLAIM','HYPOTHESIS') and new.status in ('CONTESTED','UNRESOLVED','PROBABLE','POSSIBLE') then
    perform public.enqueue_unresolved_research_item(new.owner_id,'UNRESOLVED_ITEM_REGISTERED',new.id,new.object_type,new.id,
      'Unresolved research item registered; review existing evidence and keep its status provisional.');
  end if;
  if tg_op='INSERT' then
    for item in select id,object_type from public.evidence_objects
      where owner_id=new.owner_id and id<>new.id and object_type in ('CLAIM','HYPOTHESIS')
      and status in ('CONTESTED','UNRESOLVED','PROBABLE','POSSIBLE')
    loop
      perform public.enqueue_unresolved_research_item(new.owner_id,'EVIDENCE_ADDED',new.id,item.object_type,item.id,
        'New evidence object registered; relevance to this unresolved item is not yet established.');
    end loop;
    for item in select id from public.research_conflicts
      where owner_id=new.owner_id and status in ('OPEN','UNDER_REVIEW','UNRESOLVED','BLOCKED')
    loop
      perform public.enqueue_unresolved_research_item(new.owner_id,'EVIDENCE_ADDED',new.id,'CONFLICT',item.id,
        'New evidence object registered; assess whether it changes either side of this open conflict.');
    end loop;
    for item in select id from public.relationship_edges
      where owner_id=new.owner_id and status='CONTESTED'
    loop
      perform public.enqueue_unresolved_research_item(new.owner_id,'EVIDENCE_ADDED',new.id,'RELATIONSHIP',item.id,
        'New evidence object registered; assess whether it changes this contested relationship.');
    end loop;
  end if;
  return new;
end;
$$;
drop trigger if exists evidence_reassessment_queue on public.evidence_objects;
create trigger evidence_reassessment_queue after insert on public.evidence_objects
for each row execute function public.queue_reassessment_after_evidence_change();

create or replace function public.queue_reassessment_after_conflict()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status in ('OPEN','UNDER_REVIEW','UNRESOLVED','BLOCKED') then
    if new.affected_claim_id is not null then
      perform public.enqueue_unresolved_research_item(new.owner_id,'CONFLICT_OPENED',new.id,'CLAIM',new.affected_claim_id,
        'A conflict is open against this claim; both positions remain visible pending reassessment.');
    else
      perform public.enqueue_unresolved_research_item(new.owner_id,'CONFLICT_OPENED',new.id,'CONFLICT',new.id,
        'An unlinked conflict requires human triage and possible claim linkage.');
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists conflict_reassessment_queue on public.research_conflicts;
create trigger conflict_reassessment_queue after insert or update of status on public.research_conflicts
for each row execute function public.queue_reassessment_after_conflict();

create or replace function public.queue_reassessment_after_relationship()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.status='CONTESTED' then
    perform public.enqueue_unresolved_research_item(new.owner_id,'RELATIONSHIP_CONTESTED',new.id,'RELATIONSHIP',new.id,
      'Relationship has counter-evidence and must remain contested until reviewed.');
  end if;
  return new;
end;
$$;
drop trigger if exists relationship_reassessment_queue on public.relationship_edges;
create trigger relationship_reassessment_queue after insert or update of status on public.relationship_edges
for each row execute function public.queue_reassessment_after_relationship();

create or replace function public.record_reassessment_queue_audit()
returns trigger language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if length(trim(coalesce(new.change_rationale,'')))=0 then
    raise exception 'REASSESSMENT_CHANGE_REQUIRES_RATIONALE';
  end if;
  insert into public.audit_events(owner_id,entity_type,entity_id,action,before_state,after_state,rationale,actor_user_id)
  values(new.owner_id,'reassessment_queue',new.id::text,case when tg_op='INSERT' then 'CREATED' else 'UPDATED' end,
    case when tg_op='INSERT' then null else to_jsonb(old) end,to_jsonb(new),new.change_rationale,auth.uid());
  return new;
end;
$$;
drop trigger if exists reassessment_queue_audit on public.reassessment_queue;
create trigger reassessment_queue_audit after insert or update on public.reassessment_queue
for each row execute function public.record_reassessment_queue_audit();

create or replace function public.validate_reassessment_review_evidence()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare ref_id text;
begin
  for ref_id in select jsonb_array_elements_text(coalesce(new.reviewed_evidence_refs,'[]'::jsonb))
  loop
    if not exists (select 1 from public.evidence_objects where id=ref_id and owner_id=new.owner_id) then
      raise exception 'REASSESSMENT_EVIDENCE_REFERENCE_NOT_FOUND_OR_NOT_OWNED';
    end if;
  end loop;
  if new.status='REASSESSED' and (new.relevance_status<>'RELEVANT' or length(trim(coalesce(new.reviewer_note,'')))=0 or jsonb_array_length(new.reviewed_evidence_refs)=0) then
    raise exception 'REASSESSMENT_CLOSURE_REQUIRES_NOTE_AND_EVIDENCE';
  end if;
  if new.status='NOT_RELEVANT' and (new.relevance_status<>'NOT_RELEVANT' or length(trim(coalesce(new.reviewer_note,'')))=0) then
    raise exception 'NOT_RELEVANT_CLOSURE_REQUIRES_NOTE';
  end if;
  return new;
end;
$$;
drop trigger if exists reassessment_review_evidence_guard on public.reassessment_queue;
create trigger reassessment_review_evidence_guard
before insert or update on public.reassessment_queue
for each row execute function public.validate_reassessment_review_evidence();
