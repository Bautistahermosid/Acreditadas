-- ═══════════════════════════════════════════════════════════════
-- Paso 3 · Borrar las tablas viejas con contraseñas en texto plano
-- Correr SOLO después de migrar a los redactores desde el panel.
-- ═══════════════════════════════════════════════════════════════

drop table if exists public.users;
drop table if exists public.config;
