-- Preserve graph identity and conflict positions; changes are additive and auditable.
create or replace function public.guard_relationship_edge_history()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare field_name text; old_values jsonb; new_values jsonb; old_count integer; new_count integer; i integer;
begin
  if old.source_id is distinct from new.source_id or old.target_id is distinct from new.target_id then
    raise exception 'RELATIONSHIP_ENDPOINTS_ARE_IMMUTABLE';
  end if;
  foreach field_name in array array['evidence_refs','contradicting_evidence_refs'] loop
    old_values:=coalesce(to_jsonb(old)->field_name,'[]'::jsonb);
    new_values:=coalesce(to_jsonb(new)->field_name,'[]'::jsonb);
    if jsonb_typeof(old_values)<>'array' or jsonb_typeof(new_values)<>'array' then
      raise exception 'RELATIONSHIP_EVIDENCE_FIELDS_MUST_REMAIN_ARRAYS';
    end if;
    old_count:=jsonb_array_length(old_values);new_count:=jsonb_array_length(new_values);
    if new_count<old_count then raise exception 'RELATIONSHIP_EVIDENCE_CANNOT_BE_REMOVED';end if;
    if old_count>0 then
      for i in 0..old_count-1 loop
        if old_values->i is distinct from new_values->i then
          raise exception 'RELATIONSHIP_EVIDENCE_IS_APPEND_ONLY';
        end if;
      end loop;
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists relationship_edge_history_guard on public.relationship_edges;
create trigger relationship_edge_history_guard before update on public.relationship_edges
for each row execute function public.guard_relationship_edge_history();

create or replace function public.guard_dependency_group_history()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare field_name text; old_values jsonb; new_values jsonb; old_count integer; new_count integer; i integer;
begin
  if old.dependency_type is distinct from new.dependency_type then
    raise exception 'DEPENDENCY_TYPE_IS_IMMUTABLE';
  end if;
  foreach field_name in array array['member_source_ids','origin_source_ids','derivation_chain'] loop
    old_values:=coalesce(to_jsonb(old)->field_name,'[]'::jsonb);
    new_values:=coalesce(to_jsonb(new)->field_name,'[]'::jsonb);
    if jsonb_typeof(old_values)<>'array' or jsonb_typeof(new_values)<>'array' then
      raise exception 'DEPENDENCY_PROVENANCE_FIELDS_MUST_REMAIN_ARRAYS';
    end if;
    old_count:=jsonb_array_length(old_values);new_count:=jsonb_array_length(new_values);
    if new_count<old_count then raise exception 'DEPENDENCY_PROVENANCE_CANNOT_BE_REMOVED';end if;
    if old_count>0 then
      for i in 0..old_count-1 loop
        if old_values->i is distinct from new_values->i then
          raise exception 'DEPENDENCY_PROVENANCE_IS_APPEND_ONLY';
        end if;
      end loop;
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists dependency_group_history_guard on public.source_dependency_groups;
create trigger dependency_group_history_guard before update on public.source_dependency_groups
for each row execute function public.guard_dependency_group_history();

create or replace function public.guard_research_conflict_history()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare
  old_history jsonb;
  new_history jsonb;
  prior_resolution jsonb;
  old_count integer;
  i integer;
  field_name text;
  old_refs jsonb;
  new_refs jsonb;
  old_ref_count integer;
  new_ref_count integer;
begin
  if old.conflict_statement is distinct from new.conflict_statement or
     old.affected_claim_id is distinct from new.affected_claim_id then
    raise exception 'CONFLICT_IDENTITY_IS_IMMUTABLE';
  end if;
  foreach field_name in array array['position_a','position_b'] loop
    if ((to_jsonb(old)->field_name) - 'evidence_refs') is distinct from ((to_jsonb(new)->field_name) - 'evidence_refs') then
      raise exception 'CONFLICT_POSITION_STATEMENT_IS_IMMUTABLE';
    end if;
    old_refs:=coalesce((to_jsonb(old)->field_name)->'evidence_refs','[]'::jsonb);
    new_refs:=coalesce((to_jsonb(new)->field_name)->'evidence_refs','[]'::jsonb);
    if jsonb_typeof(old_refs)<>'array' or jsonb_typeof(new_refs)<>'array' then
      raise exception 'CONFLICT_EVIDENCE_REFERENCES_MUST_REMAIN_ARRAYS';
    end if;
    old_ref_count:=jsonb_array_length(old_refs);new_ref_count:=jsonb_array_length(new_refs);
    if new_ref_count<old_ref_count then raise exception 'CONFLICT_EVIDENCE_CANNOT_BE_REMOVED';end if;
    if old_ref_count>0 then
      for i in 0..old_ref_count-1 loop
        if old_refs->i is distinct from new_refs->i then
          raise exception 'CONFLICT_EVIDENCE_IS_APPEND_ONLY';
        end if;
      end loop;
    end if;
  end loop;

  if old.resolution is not null then
    if new.resolution is null then
      raise exception 'CONFLICT_RESOLUTION_HISTORY_CANNOT_BE_REMOVED';
    end if;
    if new.resolution is distinct from old.resolution then
      old_history:=case when jsonb_typeof(old.resolution->'history')='array' then old.resolution->'history' else '[]'::jsonb end;
      new_history:=new.resolution->'history';
      if not (new.resolution ? 'history') or jsonb_typeof(new_history) is distinct from 'array' then
        raise exception 'CONFLICT_RESOLUTION_HISTORY_MUST_BE_PRESERVED';
      end if;
      old_count:=jsonb_array_length(old_history);
      if jsonb_array_length(new_history)<old_count+1 then
        raise exception 'CONFLICT_RESOLUTION_HISTORY_CANNOT_BE_SHORTENED';
      end if;
      if old_count>0 then
        for i in 0..old_count-1 loop
          if old_history->i is distinct from new_history->i then
            raise exception 'CONFLICT_RESOLUTION_HISTORY_IS_APPEND_ONLY';
          end if;
        end loop;
      end if;
      prior_resolution:=new_history->old_count;
      if prior_resolution->'conclusion' is distinct from old.resolution->'conclusion' or
         prior_resolution->'evidence_refs' is distinct from old.resolution->'evidence_refs' then
        raise exception 'PRIOR_CONFLICT_RESOLUTION_MUST_BE_CARRIED_FORWARD';
      end if;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists research_conflict_history_guard on public.research_conflicts;
create trigger research_conflict_history_guard before update on public.research_conflicts
for each row execute function public.guard_research_conflict_history();
