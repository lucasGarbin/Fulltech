-- Rate limiting for the public Integrity channel.
-- Stores only an HMAC of the request IP and its hourly attempt counter.
begin;

create table if not exists public.integrity_report_rate_limits (
  ip_hash text primary key check (ip_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null default now(),
  attempts integer not null check (attempts > 0)
);

create index if not exists idx_integrity_report_rate_limits_window
  on public.integrity_report_rate_limits (window_started_at);

alter table public.integrity_report_rate_limits enable row level security;
revoke all on public.integrity_report_rate_limits from public, anon, authenticated;

create or replace function public.consume_integrity_report_attempt(p_ip_hash text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  current_attempts integer;
begin
  if p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid IP hash.' using errcode = '22023';
  end if;

  insert into public.integrity_report_rate_limits as existing (ip_hash, window_started_at, attempts)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
    set window_started_at = case
          when existing.window_started_at <= now() - interval '1 hour' then now()
          else existing.window_started_at
        end,
        attempts = case
          when existing.window_started_at <= now() - interval '1 hour' then 1
          else existing.attempts + 1
        end
  returning attempts into current_attempts;

  delete from public.integrity_report_rate_limits
  where window_started_at < now() - interval '24 hours';

  return current_attempts;
end;
$$;

revoke all on function public.consume_integrity_report_attempt(text) from public, anon, authenticated;
grant execute on function public.consume_integrity_report_attempt(text) to service_role;

notify pgrst, 'reload schema';
commit;
