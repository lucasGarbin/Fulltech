-- =====================================================================
-- GARANTIAS — Fulltech Equipamentos  (script único e idempotente)
-- Rode no SQL Editor do Supabase. Pode ser executado de novo sem perda de dados.
-- Requer: public.is_catalog_admin()  (criada em supabase/setup.sql)
--
-- SEGURANÇA: as tabelas NÃO são legíveis pelo público. A consulta do cliente
-- passa SOMENTE pela função get_warranty_by_serial() (um equipamento por vez,
-- apenas se estiver publicado). Só administradores leem/gravam as tabelas.
-- =====================================================================

-- ---------- Tabelas ----------
create table if not exists public.warranties (
  id uuid primary key default gen_random_uuid(),
  serial_number text not null unique check (char_length(trim(serial_number)) between 4 and 30),
  public_access_code text not null default replace(gen_random_uuid()::text, '-', ''),
  model text not null check (char_length(trim(model)) between 2 and 150),
  nfe_number text check (nfe_number is null or char_length(nfe_number) <= 30),
  warranty_start_date date not null,
  warranty_months integer not null check (warranty_months > 0 and warranty_months <= 120),
  warranty_end_date date,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create table if not exists public.warranty_components (
  id uuid primary key default gen_random_uuid(),
  warranty_id uuid not null references public.warranties(id) on delete cascade,
  component_type text not null default 'outros',
  component_name text not null check (char_length(trim(component_name)) between 2 and 100),
  serial_number text not null check (char_length(trim(serial_number)) between 2 and 50),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

-- Atualização de instalações anteriores (warranties.sql antigo)
alter table public.warranties add column if not exists nfe_number text;
alter table public.warranties add column if not exists public_access_code text;
alter table public.warranties add column if not exists published boolean not null default true; -- registros antigos continuam visíveis
alter table public.warranties alter column published set default false;                         -- novos nascem como rascunho
update public.warranties
   set public_access_code = replace(gen_random_uuid()::text, '-', '')
 where public_access_code is null or public_access_code !~ '^[0-9a-fA-F]{32}$';
alter table public.warranties alter column public_access_code
  set default replace(gen_random_uuid()::text, '-', '');
alter table public.warranties alter column public_access_code set not null;
alter table public.warranty_components add column if not exists component_type text not null default 'outros';
alter table public.warranty_components add column if not exists position integer not null default 0;

-- o unique antigo (warranty_id, nome, série) impedia peças repetidas; remove qualquer unique da tabela
do $$
declare r record;
begin
  for r in select conname from pg_constraint
            where conrelid = 'public.warranty_components'::regclass and contype = 'u' loop
    execute format('alter table public.warranty_components drop constraint %I', r.conname);
  end loop;
end $$;
alter table public.warranty_components drop constraint if exists warranty_components_type_check;
alter table public.warranty_components add constraint warranty_components_type_check
  check (component_type in ('processador','placa_mae','memoria','ssd','hdd','wifi','placa_video','dvd','gabinete','fonte','outros'));

create index if not exists idx_warranties_serial on public.warranties(upper(serial_number));
create unique index if not exists idx_warranties_public_access_code on public.warranties(public_access_code);
create index if not exists idx_components_warranty on public.warranty_components(warranty_id);

-- ---------- Triggers ----------
create or replace function public.calculate_warranty_end_date()
returns trigger language plpgsql set search_path = public as $$
begin
  new.warranty_end_date := (new.warranty_start_date + make_interval(months => new.warranty_months))::date;
  return new;
end $$;

drop trigger if exists set_warranty_end_date on public.warranties;
create trigger set_warranty_end_date before insert or update on public.warranties
  for each row execute function public.calculate_warranty_end_date();

create or replace function public.update_updated_at_column()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists update_warranties_updated_at on public.warranties;
create trigger update_warranties_updated_at before update on public.warranties
  for each row execute function public.update_updated_at_column();

-- ---------- Segurança (RLS) ----------
-- A view antiga rodava com permissões do dono e expunha tudo ao público.
drop view if exists public.warranties_with_status;

alter table public.warranties enable row level security;
alter table public.warranty_components enable row level security;

-- remove as políticas públicas da versão anterior
drop policy if exists "Anyone can query warranties by serial" on public.warranties;
drop policy if exists "Anyone can view warranty components" on public.warranty_components;

revoke all on public.warranties, public.warranty_components from anon;
revoke all on public.warranties, public.warranty_components from authenticated;
grant select, insert, update, delete on public.warranties, public.warranty_components to authenticated;

do $$
declare t text;
begin
  foreach t in array array['warranties','warranty_components'] loop
    execute format('drop policy if exists "Admins select %1$s" on public.%1$s', t);
    execute format('drop policy if exists "Admins can insert %1$s" on public.%1$s', t);
    execute format('drop policy if exists "Admins can update %1$s" on public.%1$s', t);
    execute format('drop policy if exists "Admins can delete %1$s" on public.%1$s', t);
    execute format('create policy "Admins select %1$s" on public.%1$s for select to authenticated using (public.is_catalog_admin())', t);
    execute format('create policy "Admins can insert %1$s" on public.%1$s for insert to authenticated with check (public.is_catalog_admin())', t);
    execute format('create policy "Admins can update %1$s" on public.%1$s for update to authenticated using (public.is_catalog_admin()) with check (public.is_catalog_admin())', t);
    execute format('create policy "Admins can delete %1$s" on public.%1$s for delete to authenticated using (public.is_catalog_admin())', t);
  end loop;
end $$;
-- políticas com nomes da versão anterior
drop policy if exists "Admins can insert components" on public.warranty_components;
drop policy if exists "Admins can update components" on public.warranty_components;
drop policy if exists "Admins can delete components" on public.warranty_components;

-- ---------- Salvar equipamento + peças de forma atômica (admin) ----------
create or replace function public.warranty_save(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid := nullif(p->>'id', '')::uuid;
  v_serial text := upper(trim(coalesce(p->>'serial_number', '')));
  v_model text := trim(coalesce(p->>'model', ''));
  v_nfe text := nullif(trim(coalesce(p->>'nfe_number', '')), '');
  v_start date := (p->>'warranty_start_date')::date;
  v_months int := (p->>'warranty_months')::int;
  v_pub boolean := (p->>'published')::boolean;
  c jsonb;
  i int := 0;
begin
  if not public.is_catalog_admin() then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  if v_serial !~ '^[A-Z0-9][A-Z0-9._-]{3,29}$' then
    raise exception 'Número de série do equipamento inválido.' using errcode = '22023';
  end if;
  if char_length(v_model) not between 2 and 150 then
    raise exception 'Informe o modelo do equipamento.' using errcode = '22023';
  end if;
  if v_start is null or v_months is null or v_months not between 1 and 120 then
    raise exception 'Data de compra ou tempo de garantia inválido.' using errcode = '22023';
  end if;
  if jsonb_array_length(coalesce(p->'components', '[]'::jsonb)) > 60 then
    raise exception 'Peças demais para um equipamento.' using errcode = '22023';
  end if;

  if v_id is null then
    insert into public.warranties (serial_number, model, nfe_number, warranty_start_date, warranty_months, published, created_by)
    values (v_serial, v_model, v_nfe, v_start, v_months, coalesce(v_pub, false), auth.uid())
    returning id into v_id;
  else
    update public.warranties
       set serial_number = v_serial, model = v_model, nfe_number = v_nfe,
           warranty_start_date = v_start, warranty_months = v_months,
           published = coalesce(v_pub, published)
     where id = v_id;
    if not found then
      raise exception 'Equipamento não encontrado.' using errcode = 'P0002';
    end if;
    delete from public.warranty_components where warranty_id = v_id;
  end if;

  for c in select * from jsonb_array_elements(coalesce(p->'components', '[]'::jsonb)) loop
    insert into public.warranty_components (warranty_id, component_type, component_name, serial_number, position)
    values (
      v_id,
      coalesce(nullif(c->>'type', ''), 'outros'),
      coalesce(nullif(trim(c->>'name'), ''), 'Outros'),
      upper(trim(c->>'serial')),
      i
    );
    i := i + 1;
  end loop;

  return v_id;
end $$;

revoke all on function public.warranty_save(jsonb) from public, anon;
grant execute on function public.warranty_save(jsonb) to authenticated;

-- ---------- Consulta pública (um equipamento publicado por vez) ----------
drop function if exists public.get_warranty_by_serial(text);
drop function if exists public.get_warranty_by_serial(text, text);
create function public.get_warranty_by_serial(search_serial text, access_code text)
returns table (warranty_start_date date, warranty_months integer, warranty_end_date date, server_now timestamptz, components jsonb)
language sql stable security definer set search_path = public as $$
  select
    w.warranty_start_date, w.warranty_months, w.warranty_end_date, now(),
    coalesce((
      select jsonb_agg(jsonb_build_object(
               'type', c.component_type, 'name', c.component_name
             ) order by c.position, c.created_at)
        from public.warranty_components c where c.warranty_id = w.id
    ), '[]'::jsonb)
  from public.warranties w
  where w.published
    and char_length(trim(coalesce(search_serial, ''))) between 4 and 30
    and upper(w.serial_number) = upper(trim(search_serial))
    and trim(coalesce(access_code, '')) ~ '^[0-9a-fA-F]{32}$'
    and upper(w.public_access_code) = upper(trim(access_code))
  limit 1;
$$;

revoke all on function public.get_warranty_by_serial(text, text) from public, anon, authenticated;
grant execute on function public.get_warranty_by_serial(text, text) to anon, authenticated;

-- Faz a API do Supabase enxergar as tabelas/funções novas imediatamente
notify pgrst, 'reload schema';