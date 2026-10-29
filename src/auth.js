import { supabase } from './supabaseClient';

// Supabase Auth trabaja con emails; los redactores entran con su usuario y
// lo convertimos a un email interno. Debe coincidir con la Edge Function.
const USER_EMAIL_DOMAIN = 'acreditadas.local';

const toEmail = username => `${username.toLowerCase().trim()}@${USER_EMAIL_DOMAIN}`;

// ── Perfil del usuario logueado → sesión de la app ───────────
async function loadProfile(authUser) {
  if (!authUser) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('username, name, is_admin')
    .eq('id', authUser.id)
    .single();

  if (error || !data) return null;
  return { id: authUser.id, username: data.username, name: data.name, isAdmin: data.is_admin };
}

// ── Check active session ──────────────────────────────────────
export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return loadProfile(session?.user);
}

// ── Escuchar logins, logouts y vencimientos de sesión ─────────
export function onSessionChange(callback) {
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
    // Diferido: no se puede consultar Supabase dentro del propio callback
    setTimeout(async () => callback(await loadProfile(session?.user)), 0);
  });
  return () => subscription.unsubscribe();
}

// ── Login: la contraseña la verifica Supabase, nunca el navegador ──
export async function login(username, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: toEmail(username),
    password,
  });
  if (error || !data.user) return null;

  const profile = await loadProfile(data.user);
  if (!profile) {
    // Cuenta sin perfil = sin permisos de redactor
    await supabase.auth.signOut();
    return null;
  }
  return profile;
}

// ── Logout ────────────────────────────────────────────────────
export async function logout() {
  await supabase.auth.signOut();
}

// ── Administración (solo admins) ──────────────────────────────
export async function listUsers() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, name, is_admin')
    .order('created_at');
  if (error) throw error;
  return data;
}

export async function updateUserProfile(id, fields) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', id);
  if (error) throw error;
}

// Crear, borrar y cambiar contraseñas pasa por la Edge Function "admin-users"
export async function adminAction(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke('admin-users', {
    body: { action, ...payload },
  });
  if (error) {
    let message = error.message;
    try { message = (await error.context.json()).error || message; } catch { /* respuesta sin JSON */ }
    throw new Error(message);
  }
  return data;
}
