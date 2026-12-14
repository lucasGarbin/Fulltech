begin;

do $$
declare
  v_published_id uuid := gen_random_uuid();
  v_unpublished_id uuid := gen_random_uuid();
  v_published_serial text := 'TST' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  v_unpublished_serial text := 'TST' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  v_published_code text := replace(gen_random_uuid()::text, '-', '');
  v_unpublished_code text := replace(gen_random_uuid()::text, '-', '');
begin
  if to_regprocedure('public.get_warranty_by_serial(text)') is not null then
    raise exception 'The serial-only public lookup function still exists.';
  end if;

  insert into public.warranties (
    id, serial_number, public_access_code, model, nfe_number,
    warranty_start_date, warranty_months, published
  ) values
    (v_published_id, v_published_serial, v_published_code, 'Test equipment', 'PRIVATE-NFE', current_date, 12, true),
    (v_unpublished_id, v_unpublished_serial, v_unpublished_code, 'Unpublished equipment', 'PRIVATE-NFE', current_date, 12, false);

  insert into public.warranty_components (warranty_id, component_type, component_name, serial_number)
  values (v_published_id, 'processador', 'Test processor', 'PRIVATE-COMPONENT-SERIAL');

  perform set_config('test.warranty_serial', v_published_serial, true);
  perform set_config('test.warranty_code', v_published_code, true);
  perform set_config('test.unpublished_serial', v_unpublished_serial, true);
  perform set_config('test.unpublished_code', v_unpublished_code, true);
end $$;

set local role anon;

do $$
declare
  v_result record;
  v_serial text := current_setting('test.warranty_serial');
  v_code text := current_setting('test.warranty_code');
  v_unpublished_serial text := current_setting('test.unpublished_serial');
  v_unpublished_code text := current_setting('test.unpublished_code');
begin
  if not has_function_privilege('anon', 'public.get_warranty_by_serial(text,text)', 'EXECUTE') then
    raise exception 'Anonymous clients cannot execute the public lookup function.';
  end if;
  if has_table_privilege('anon', 'public.warranties', 'SELECT')
     or has_table_privilege('anon', 'public.warranty_components', 'SELECT') then
    raise exception 'Anonymous clients have direct read access to warranty tables.';
  end if;

  select * into v_result
  from public.get_warranty_by_serial(v_serial, v_code);
  if not found then
    raise exception 'Anonymous lookup with the correct access code failed.';
  end if;
  if to_jsonb(v_result) ?| array['nfe_number', 'public_access_code', 'serial_number', 'model', 'warranty_id'] then
    raise exception 'The public result contains fields that should remain private.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(v_result.components) as item(value)
    where item.value ? 'serial' or item.value ? 'id'
  ) then
    raise exception 'Component serials or internal IDs are exposed in the public result.';
  end if;
  if exists (
    select 1
    from public.get_warranty_by_serial(v_serial, repeat('0', 32))
  ) then
    raise exception 'Anonymous lookup accepted an incorrect access code.';
  end if;
  if exists (
    select 1
    from public.get_warranty_by_serial(v_unpublished_serial, v_unpublished_code)
  ) then
    raise exception 'Anonymous lookup returned an unpublished warranty.';
  end if;
  raise notice 'Anonymous lookup security checks passed.';
end $$;

reset role;
select set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
set local role authenticated;

do $$
declare
  v_result record;
  v_serial text := current_setting('test.warranty_serial');
  v_code text := current_setting('test.warranty_code');
  v_count integer;
begin
  if not has_function_privilege('authenticated', 'public.get_warranty_by_serial(text,text)', 'EXECUTE') then
    raise exception 'Authenticated clients cannot execute the public lookup function.';
  end if;

  select * into v_result
  from public.get_warranty_by_serial(v_serial, v_code);
  if not found then
    raise exception 'Authenticated lookup with the correct access code failed.';
  end if;
  if to_jsonb(v_result) ?| array['nfe_number', 'public_access_code', 'serial_number', 'model', 'warranty_id'] then
    raise exception 'The authenticated public result contains fields that should remain private.';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(v_result.components) as item(value)
    where item.value ? 'serial' or item.value ? 'id'
  ) then
    raise exception 'Component serials or internal IDs are exposed to authenticated clients.';
  end if;

  select count(*) into v_count from public.warranties;
  if v_count <> 0 then
    raise exception 'RLS allows a non-admin authenticated client to read warranty rows.';
  end if;
  select count(*) into v_count from public.warranty_components;
  if v_count <> 0 then
    raise exception 'RLS allows a non-admin authenticated client to read component rows.';
  end if;
  raise notice 'Authenticated lookup and RLS checks passed.';
end $$;

rollback;
