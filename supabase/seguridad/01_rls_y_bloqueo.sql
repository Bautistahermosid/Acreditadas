-- ═══════════════════════════════════════════════════════════════
-- Paso 1 · Cerrar la base de datos y activar Supabase Auth
-- Correr en Supabase → SQL Editor. Se puede correr más de una vez.
-- ═══════════════════════════════════════════════════════════════

-- ── 1. Perfiles de redactores (reemplaza a la tabla "users") ─────
-- Las contraseñas ya NO se guardan acá: las maneja Supabase Auth.
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique,
  name       text not null,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ── 2. Helpers de permisos ──────────────────────────────────────
-- security definer: consultan profiles sin quedar atrapados en sus políticas.
create or replace function public.is_redactor()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ── 3. Políticas de profiles ────────────────────────────────────
-- Cada redactor ve su perfil; el admin ve y edita todos.
-- Crear y borrar cuentas solo se hace desde la Edge Function "admin-users".
drop policy if exists "profiles: ver propio o admin" on public.profiles;
create policy "profiles: ver propio o admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: admin edita" on public.profiles;
create policy "profiles: admin edita" on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 4. Noticias: lectura pública, escritura solo redactores ─────
alter table public.news enable row level security;

do $$
declare p record;
begin
  -- Borra cualquier política vieja de news (las que dejaban escribir a todos)
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'news' loop
    execute format('drop policy %I on public.news', p.policyname);
  end loop;
end $$;

create policy "news: lectura pública" on public.news
  for select to anon, authenticated
  using (true);

create policy "news: redactores crean" on public.news
  for insert to authenticated
  with check (public.is_redactor());

create policy "news: redactores editan" on public.news
  for update to authenticated
  using (public.is_redactor())
  with check (public.is_redactor());

create policy "news: redactores borran" on public.news
  for delete to authenticated
  using (public.is_redactor());

-- ── 5. Contador de lecturas sin dar permiso de edición ──────────
-- Los visitantes solo pueden sumar 1 a "reads", nada más.
create or replace function public.increment_reads(news_id text)
returns integer language sql security definer set search_path = public as $$
  update public.news set reads = coalesce(reads, 0) + 1
  where id = news_id
  returning reads;
$$;

revoke all on function public.increment_reads(text) from public;
grant execute on function public.increment_reads(text) to anon, authenticated;

-- ── 6. Cerrar las tablas viejas con contraseñas ─────────────────
-- Quedan accesibles solo con la clave privada (la usa la Edge Function
-- para migrar). Se borran del todo en el paso 3.
do $$
declare t text; p record;
begin
  foreach t in array array['users', 'config'] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
        execute format('drop policy %I on public.%I', p.policyname, t);
      end loop;
      execute format('revoke all on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $$;
