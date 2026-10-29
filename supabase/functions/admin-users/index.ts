// Edge Function "admin-users"
// Crear, borrar y cambiar contraseñas de redactores necesita la clave privada
// (service role), que nunca puede estar en el navegador. Esta función corre en
// Supabase, verifica que quien llama sea admin y recién ahí ejecuta la acción.
import { createClient } from 'npm:@supabase/supabase-js@2.108.2';

// Tiene que coincidir con USER_EMAIL_DOMAIN en src/auth.js
const USER_EMAIL_DOMAIN = 'acreditadas.local';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function toEmail(username: string) {
  return `${username}@${USER_EMAIL_DOMAIN}`;
}

function normalizeUsername(raw: unknown) {
  const u = String(raw ?? '').trim().toLowerCase();
  return /^[a-z0-9._-]{2,32}$/.test(u) ? u : null;
}

function randomPassword(length = 12) {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, b => chars[b % chars.length]).join('');
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  // ── Solo admins ────────────────────────────────────────────────
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: { user } } = await admin.auth.getUser(token);
  if (!user) return json({ error: 'No autenticado.' }, 401);

  const { data: me } = await admin.from('profiles').select('is_admin').eq('id', user.id).single();
  if (!me?.is_admin) return json({ error: 'Solo un administrador puede hacer esto.' }, 403);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: 'Pedido inválido.' }, 400); }

  switch (body.action) {
    // ── Crear redactor ───────────────────────────────────────────
    case 'create': {
      const username = normalizeUsername(body.username);
      const name = String(body.name ?? '').trim();
      const password = String(body.password ?? '');
      if (!username) return json({ error: 'Usuario inválido: usá letras, números, punto o guion (2 a 32).' }, 400);
      if (!name) return json({ error: 'Falta el nombre visible.' }, 400);
      if (password.length < 8) return json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, 400);

      const { data: created, error } = await admin.auth.admin.createUser({
        email: toEmail(username), password, email_confirm: true,
      });
      if (error || !created.user) return json({ error: error?.message ?? 'No se pudo crear el usuario.' }, 400);

      const { error: pErr } = await admin.from('profiles').insert({
        id: created.user.id, username, name, is_admin: body.is_admin === true,
      });
      if (pErr) {
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: pErr.message }, 400);
      }
      return json({ ok: true });
    }

    // ── Cambiar contraseña ───────────────────────────────────────
    case 'set_password': {
      const password = String(body.password ?? '');
      if (password.length < 8) return json({ error: 'La contraseña debe tener al menos 8 caracteres.' }, 400);
      const { error } = await admin.auth.admin.updateUserById(String(body.user_id), { password });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    // ── Borrar redactor ──────────────────────────────────────────
    case 'delete': {
      const id = String(body.user_id);
      if (id === user.id) return json({ error: 'No podés borrar tu propia cuenta.' }, 400);
      const { error } = await admin.auth.admin.deleteUser(id); // el perfil se borra en cascada
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    // ── Migración única desde la tabla vieja "users" ─────────────
    // Crea las cuentas con contraseñas NUEVAS al azar (las viejas quedaron
    // expuestas) y las devuelve una sola vez para repartirlas.
    case 'migrate': {
      const { data: oldUsers, error } = await admin.from('users').select('username, name, is_admin');
      if (error) return json({ error: 'No se encontró la tabla vieja "users" (¿ya se migró?).' }, 400);

      const { data: existing } = await admin.from('profiles').select('username');
      const taken = new Set((existing ?? []).map(p => p.username));
      const results: { username: string; name: string; password?: string; error?: string }[] = [];

      for (const old of oldUsers ?? []) {
        const username = normalizeUsername(old.username);
        if (!username || taken.has(username)) continue;
        const password = randomPassword();
        const { data: created, error: cErr } = await admin.auth.admin.createUser({
          email: toEmail(username), password, email_confirm: true,
        });
        if (cErr || !created.user) {
          results.push({ username, name: old.name, error: cErr?.message ?? 'Error al crear' });
          continue;
        }
        await admin.from('profiles').insert({
          id: created.user.id, username, name: old.name, is_admin: old.is_admin === true,
        });
        taken.add(username);
        results.push({ username, name: old.name, password });
      }
      return json({ ok: true, results });
    }

    default:
      return json({ error: 'Acción desconocida.' }, 400);
  }
});
