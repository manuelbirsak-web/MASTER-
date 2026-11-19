-- MASTER private Control Center baseline. Apply only to a dedicated private Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.work_items (
  id text primary key,
  owner_id uuid not null references auth.users(id) on delete restrict,
  item_type text not null check (item_type in ('DEVELOPMENT','SOURCE_REVIEW','EVIDENCE_REVIEW','IDENTITY_REVIEW','RELATIONSHIP_REVIEW','CONFLICT','FALSE_POSITIVE_AUDIT','FALSE_NEGATIVE_AUDIT','RELATIONSHIP_COMPLETENESS_AUDIT','VALIDATION','CRITIC_FINDING','GUARDIAN_FINDING','DEPLOYMENT','SECURITY')),
  title text not null check (length(trim(title)) > 0),
  description text not null check (length(trim(description)) > 0),
  status text not null check (status in ('OPEN','TRIAGED','IN_PROGRESS','BLOCKED','READY_FOR_REVIEW','VERIFIED','CLOSED','REOPENED','WONT_FIX_WITH_REASON')),
  priority text not null check (priority in ('CRITICAL','HIGH','MEDIUM','LOW')),
  payload jsonb not null default '{}'::jsonb,
  completion_evidence jsonb not null default '[]'::jsonb,
  closure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_items_close_evidence check (
    status not in ('VERIFIED','CLOSED') or
    (case when jsonb_typeof(completion_evidence) = 'array' then jsonb_array_length(completion_evidence) > 0 else false end)
  ),
  constraint work_items_wont_fix_reason check (
    status <> 'WONT_FIX_WITH_REASON' or length(trim(coalesce(closure_reason,''))) > 0
  )
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  before_state jsonb,
  after_state jsonb,
  rationale text not null check (length(trim(rationale)) > 0),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table public.work_items enable row level security;
alter table public.audit_events enable row level security;

drop policy if exists "owner reads own work items" on public.work_items;
create policy "owner reads own work items" on public.work_items for select using (auth.uid() = owner_id);
drop policy if exists "owner inserts own work items" on public.work_items;
create policy "owner inserts own work items" on public.work_items for insert with check (auth.uid() = owner_id);
drop policy if exists "owner updates own work items" on public.work_items;
create policy "owner updates own work items" on public.work_items for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "owner reads own audit events" on public.audit_events;
create policy "owner reads own audit events" on public.audit_events for select using (auth.uid() = owner_id);
drop policy if exists "owner appends own audit events" on public.audit_events;
-- Audit writes are performed only by SECURITY DEFINER database triggers; authenticated clients cannot forge events.

create or replace function public.reject_audit_mutation()
returns trigger language plpgsql as $$
begin
  raise exception 'AUDIT_EVENTS_ARE_APPEND_ONLY';
end;
$$;

drop trigger if exists audit_events_immutable on public.audit_events;
create trigger audit_events_immutable before update or delete on public.audit_events
for each row execute function public.reject_audit_mutation();


create or replace function public.record_work_item_audit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $work_item_audit$
declare
  rationale_text text;
begin
  rationale_text := nullif(trim(coalesce(new.payload->>'change_rationale','')), '');
  if rationale_text is null then
    raise exception 'WORK_ITEM_CHANGE_REQUIRES_RATIONALE';
  end if;

  insert into public.audit_events (
    owner_id, entity_type, entity_id, action, before_state, after_state, rationale, actor_user_id
  ) values (
    new.owner_id,
    'WORK_ITEM',
    new.id,
    case when tg_op = 'INSERT' then 'CREATED' else 'UPDATED' end,
    case when tg_op = 'INSERT' then null else to_jsonb(old) end,
    to_jsonb(new),
    rationale_text,
    auth.uid()
  );
  return new;
end;
$work_item_audit$;

drop trigger if exists work_items_audit_after_write on public.work_items;
create trigger work_items_audit_after_write
after insert or update on public.work_items
for each row execute function public.record_work_item_audit();

grant select, insert, update on public.work_items to authenticated;
grant select on public.audit_events to authenticated;

create index if not exists work_items_owner_status_idx on public.work_items(owner_id, status);
create index if not exists work_items_owner_priority_idx on public.work_items(owner_id, priority);
create index if not exists audit_events_owner_created_idx on public.audit_events(owner_id, created_at desc);

-- No seed records: real family research data must be imported only after owner access and RLS are verified.
