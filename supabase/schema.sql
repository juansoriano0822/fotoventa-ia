-- ==============================================================================
-- Esquema de base de datos de FotoVenta IA para Supabase (PostgreSQL)
-- Copiá y pegá todo este script en Supabase → SQL Editor → Run
--
-- Usa tablas propias con prefijo fv_ (fv_users, fv_payments, fv_generations)
-- para convivir sin conflictos si compartís proyecto con Crea3D, o en un
-- proyecto nuevo dedicado a FotoVenta IA.
-- ==============================================================================

create table if not exists public.fv_users (
  id text primary key,
  email text,
  ai_credits integer not null default 0 check (ai_credits >= 0),
  flyers_unlimited boolean not null default false,
  trial_counter integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fv_payments (
  mp_payment_id text primary key,
  user_id text not null references public.fv_users(id) on delete cascade,
  pack_id text not null,
  amount_ars numeric not null,
  credits_added integer not null default 0,
  status text not null,
  payment_method text,
  paid_at timestamptz not null default now()
);

create table if not exists public.fv_generations (
  id bigint generated always as identity primary key,
  user_id text not null references public.fv_users(id) on delete cascade,
  style text not null,
  aspect_ratio text not null default '1:1',
  is_trial boolean not null default false,
  image_url text,
  created_at timestamptz not null default now()
);

-- Índices para búsquedas rápidas por email (recuperación entre celular y PC) e historial
create index if not exists idx_fv_users_email_lower
  on public.fv_users (lower(email))
  where email is not null;

create index if not exists idx_fv_payments_user_id
  on public.fv_payments (user_id);

create index if not exists idx_fv_generations_user_created
  on public.fv_generations (user_id, created_at desc);

-- Función atómica para acreditar créditos y desbloquear Flyers ilimitados
create or replace function public.fv_increment_ai_credits(
  p_user_id text,
  p_delta integer,
  p_unlock_flyers boolean default false
)
returns integer
language plpgsql
security definer
as $$
declare
  v_credits integer;
begin
  insert into public.fv_users (id, ai_credits, flyers_unlimited, updated_at)
  values (p_user_id, greatest(0, p_delta), p_unlock_flyers, now())
  on conflict (id)
  do update set
    ai_credits = greatest(0, fv_users.ai_credits + p_delta),
    flyers_unlimited = fv_users.flyers_unlimited or p_unlock_flyers,
    updated_at = now()
  returning ai_credits into v_credits;

  return v_credits;
end;
$$;

-- Función atómica para descontar exactamente 1 crédito IA (previene doble gasto en paralelo)
create or replace function public.fv_consume_ai_credit(p_user_id text)
returns boolean
language plpgsql
security definer
as $$
begin
  update public.fv_users
  set
    ai_credits = ai_credits - 1,
    updated_at = now()
  where id = p_user_id
    and ai_credits >= 1;

  return found;
end;
$$;

-- Función atómica anti-abuso para reservar 1 cupo de prueba gratuita (tope diario global + email/IP/dispositivo)
create or replace function public.fv_reserve_trial_slot(
  p_day_id text,
  p_email_id text,
  p_ip_id text,
  p_fp_id text,
  p_daily_limit integer
)
returns text
language plpgsql
security definer
as $$
declare
  v_day_used integer;
  v_email_used integer;
  v_fp_used integer;
  v_ip_used integer;
begin
  -- Serializamos por día de Argentina para evitar race conditions al llegar al tope de 70/día
  perform pg_advisory_xact_lock(hashtext(p_day_id));

  select coalesce(trial_counter, 0) into v_day_used from public.fv_users where id = p_day_id;
  if coalesce(v_day_used, 0) >= p_daily_limit then
    return 'DAILY_LIMIT';
  end if;

  select coalesce(trial_counter, 0) into v_email_used from public.fv_users where id = p_email_id;
  if coalesce(v_email_used, 0) > 0 then
    return 'EMAIL_USED';
  end if;

  select coalesce(trial_counter, 0) into v_fp_used from public.fv_users where id = p_fp_id;
  if coalesce(v_fp_used, 0) > 0 then
    return 'DEVICE_USED';
  end if;

  select coalesce(trial_counter, 0) into v_ip_used from public.fv_users where id = p_ip_id;
  if coalesce(v_ip_used, 0) > 0 then
    return 'IP_USED';
  end if;

  insert into public.fv_users (id, email, ai_credits, flyers_unlimited, trial_counter, updated_at)
  values (p_day_id, null, 0, false, coalesce(v_day_used, 0) + 1, now())
  on conflict (id) do update set
    trial_counter = fv_users.trial_counter + 1,
    updated_at = now();

  insert into public.fv_users (id, email, ai_credits, flyers_unlimited, trial_counter, updated_at)
  values
    (p_email_id, null, 0, false, 1, now()),
    (p_ip_id, null, 0, false, 1, now()),
    (p_fp_id, null, 0, false, 1, now())
  on conflict (id) do update set
    trial_counter = 1,
    updated_at = now();

  return 'OK';
end;
$$;

-- Rollback atómico si fal.ai falla al procesar la foto gratuita
create or replace function public.fv_release_trial_slot(
  p_day_id text,
  p_email_id text,
  p_ip_id text,
  p_fp_id text
)
returns void
language plpgsql
security definer
as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_day_id));

  update public.fv_users
  set trial_counter = greatest(0, trial_counter - 1), updated_at = now()
  where id = p_day_id;

  update public.fv_users
  set trial_counter = 0, updated_at = now()
  where id in (p_email_id, p_ip_id, p_fp_id);
end;
$$;

-- Seguridad: RLS activo (el backend accede únicamente con service_role)
alter table public.fv_users enable row level security;
alter table public.fv_payments enable row level security;
alter table public.fv_generations enable row level security;

-- Permisos explícitos para service_role (requerido en proyectos nuevos de Supabase con claves sb_secret_)
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.fv_users to service_role;
grant select, insert, update, delete on table public.fv_payments to service_role;
grant select, insert, update, delete on table public.fv_generations to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on function public.fv_increment_ai_credits(text, integer, boolean) to service_role;
grant execute on function public.fv_consume_ai_credit(text) to service_role;
grant execute on function public.fv_reserve_trial_slot(text, text, text, text, integer) to service_role;
grant execute on function public.fv_release_trial_slot(text, text, text, text) to service_role;
