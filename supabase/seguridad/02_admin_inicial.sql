-- ═══════════════════════════════════════════════════════════════
-- Paso 2 · Darle permisos de admin a tu cuenta
-- Antes: crear el usuario en Supabase → Authentication → Users →
-- "Add user" → "Create new user", con el email
--   <tu_usuario>@acreditadas.local   (ej. bautista@acreditadas.local)
-- y tildar "Auto Confirm User".
-- Después cambiá los valores de abajo y corré esto en el SQL Editor.
-- ═══════════════════════════════════════════════════════════════

insert into public.profiles (id, username, name, is_admin)
select id, 'bautista', 'Bautista Hermosid', true
from auth.users
where email = 'bautista@acreditadas.local'
on conflict (id) do update set is_admin = true;
