-- Enforce append-only preservation of source-reported ratings at the database boundary.
create or replace function public.guard_raw_rating_history()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare
  old_assessment jsonb;
  new_assessment jsonb;
  old_ratings jsonb := '[]'::jsonb;
  new_ratings jsonb := '[]'::jsonb;
  old_count integer := 0;
  new_count integer := 0;
  first_new integer := 0;
  i integer;
  observation jsonb;
begin
  if tg_op='INSERT' then
    old_assessment := '{}'::jsonb;
  else
    old_assessment := coalesce(old.assessment,'{}'::jsonb);
  end if;
  new_assessment := coalesce(new.assessment,'{}'::jsonb);
  if old_assessment ? 'raw_ratings' then
    if not (new_assessment ? 'raw_ratings') or jsonb_typeof(new_assessment->'raw_ratings') <> 'array' then
      raise exception 'RAW_RATING_HISTORY_CANNOT_BE_REMOVED_OR_REPLACED';
    end if;
    old_ratings := old_assessment->'raw_ratings';
    new_ratings := new_assessment->'raw_ratings';
    old_count := jsonb_array_length(old_ratings);
    new_count := jsonb_array_length(new_ratings);
    if new_count < old_count then
      raise exception 'RAW_RATING_HISTORY_CANNOT_BE_SHORTENED';
    end if;
    if old_count > 0 then
      for i in 0..old_count-1 loop
        if old_ratings->i is distinct from new_ratings->i then
          raise exception 'RAW_RATING_HISTORY_IS_APPEND_ONLY';
        end if;
      end loop;
    end if;
  end if;

  if tg_op='UPDATE' and new_assessment ? 'raw_rating' and not (old_assessment ? 'raw_rating') then
    raise exception 'NEW_RATINGS_MUST_USE_APPEND_ONLY_RAW_RATINGS_ARRAY';
  end if;
  if old_assessment ? 'raw_rating' then
    if new_assessment ? 'raw_rating' then
      if new_assessment->'raw_rating' is distinct from old_assessment->'raw_rating' then
        raise exception 'LEGACY_RAW_RATING_CANNOT_BE_CHANGED';
      end if;
    else
      if jsonb_typeof(new_assessment->'raw_ratings') <> 'array' or
         jsonb_array_length(new_assessment->'raw_ratings') <= old_count or
         (new_assessment->'raw_ratings')->old_count is distinct from old_assessment->'raw_rating' then
        raise exception 'LEGACY_RAW_RATING_MUST_BE_CARRIED_FORWARD';
      end if;
      if not (old_assessment ? 'raw_ratings') then
        old_count := 1;
        first_new := 1;
      else
        first_new := old_count + 1;
      end if;
    end if;
  end if;

  new_count := case when jsonb_typeof(new_assessment->'raw_ratings')='array'
    then jsonb_array_length(new_assessment->'raw_ratings') else 0 end;
  if first_new=0 then first_new:=old_count; end if;
  if new_count > first_new then
    for i in first_new..new_count-1 loop
      observation := new_assessment->'raw_ratings'->i;
      if jsonb_typeof(observation)<>'object' or
         jsonb_typeof(observation->'value') is distinct from 'number' or
         jsonb_typeof(observation->'scale_max') is distinct from 'number' or
         (observation->>'scale_max')::numeric<=0 or
         (observation->>'value')::numeric<0 or
         (observation->>'value')::numeric>(observation->>'scale_max')::numeric or
         jsonb_typeof(observation->'source_text') is distinct from 'string' or
         length(trim(observation->>'source_text'))=0 or
         observation->>'calibration_status' is distinct from 'UNVALIDATED' or
         jsonb_typeof(observation->'recorded_at') is distinct from 'string' or
         (observation ? 'source_ref' and jsonb_typeof(observation->'source_ref') not in ('string','null')) then
        raise exception 'INVALID_RAW_RATING_OBSERVATION';
      end if;
      perform (observation->>'recorded_at')::timestamptz;
    end loop;
  end if;
  return new;
end;
$$;
drop trigger if exists evidence_raw_rating_history_guard on public.evidence_objects;
create trigger evidence_raw_rating_history_guard
before insert or update of assessment on public.evidence_objects
for each row execute function public.guard_raw_rating_history();

-- Provenance references and aliases are additive: existing entries cannot be removed or reordered.
create or replace function public.guard_evidence_provenance_arrays()
returns trigger language plpgsql
set search_path = public, pg_temp
as $$
declare
  field_name text;
  old_values jsonb;
  new_values jsonb;
  old_count integer;
  new_count integer;
  i integer;
begin
  foreach field_name in array array['source_refs','evidence_refs','aliases'] loop
    old_values := coalesce(to_jsonb(old)->field_name,'[]'::jsonb);
    new_values := coalesce(to_jsonb(new)->field_name,'[]'::jsonb);
    if jsonb_typeof(old_values)<>'array' or jsonb_typeof(new_values)<>'array' then
      raise exception 'EVIDENCE_PROVENANCE_FIELDS_MUST_REMAIN_ARRAYS';
    end if;
    old_count := jsonb_array_length(old_values);
    new_count := jsonb_array_length(new_values);
    if new_count<old_count then
      raise exception 'EVIDENCE_PROVENANCE_ENTRIES_CANNOT_BE_REMOVED';
    end if;
    if old_count>0 then
      for i in 0..old_count-1 loop
        if old_values->i is distinct from new_values->i then
          raise exception 'EVIDENCE_PROVENANCE_ENTRIES_ARE_APPEND_ONLY';
        end if;
      end loop;
    end if;
    if new_count>old_count then
      for i in old_count..new_count-1 loop
        if jsonb_typeof(new_values->i) is distinct from 'string' or length(trim(new_values->>i))=0 then
          raise exception 'EVIDENCE_PROVENANCE_ENTRY_INVALID';
        end if;
      end loop;
    end if;
  end loop;
  return new;
end;
$$;
drop trigger if exists evidence_provenance_arrays_guard on public.evidence_objects;
create trigger evidence_provenance_arrays_guard
before update of source_refs,evidence_refs,aliases on public.evidence_objects
for each row execute function public.guard_evidence_provenance_arrays();
