import { supabase } from './supabaseClient';

const DEFAULT_USERS = [
  { username: 'bauti', password: 'acreditadas1', name: 'Bauti Casales' },
];

const DEFAULT_ADMIN_PASSWORD = 'admin2026';

const STORAGE_KEYS = {
  SESSION:  'acreditadas_session',
};

// ── Init: no-op since Supabase seeds via SQL ─────────────────
export function initAuth() {
  // Configured in Supabase database
}

// ── Get users from Supabase ──────────────────────────────────
export async function getUsers() {
  const { data, error } = await supabase
    .from('users')
    .select('*');
    
  if (error) {
    console.error('Error fetching users from Supabase:', error);
    return DEFAULT_USERS;
  }
  return data || DEFAULT_USERS;
}

// ── Save users to Supabase ───────────────────────────────────
export async function saveUsers(users) {
  try {
    // Fetch current list of users to find deleted ones
    const { data: dbUsers } = await supabase.from('users').select('username');
    const dbUsernames = dbUsers ? dbUsers.map(u => u.username) : [];
    const newUsernames = users.map(u => u.username);
    
    // Delete users not present in the new list
    const toDelete = dbUsernames.filter(uname => !newUsernames.includes(uname));
    if (toDelete.length > 0) {
      await supabase.from('users').delete().in('username', toDelete);
    }
    
    // Upsert the current list
    const { error } = await supabase
      .from('users')
      .upsert(users);
      
    if (error) console.error('Error saving users to Supabase:', error);
  } catch (e) {
    console.error('Error in saveUsers:', e);
  }
}

// ── Get admin password from Supabase ─────────────────────────
export async function getAdminPassword() {
  const { data, error } = await supabase
    .from('config')
    .select('value')
    .eq('key', 'admin_password')
    .single();
    
  if (error || !data) {
    console.error('Error fetching admin password from Supabase:', error);
    return DEFAULT_ADMIN_PASSWORD;
  }
  return data.value;
}

// ── Set admin password in Supabase ───────────────────────────
export async function setAdminPassword(pw) {
  const { error } = await supabase
    .from('config')
    .update({ value: pw })
    .eq('key', 'admin_password');
    
  if (error) console.error('Error setting admin password in Supabase:', error);
}

// ── Login: checks Supabase users table ────────────────────────
export async function login(username, password) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', username.toLowerCase().trim())
    .eq('password', password)
    .single();
    
  if (error || !data) {
    return null;
  }
  
  const session = { username: data.username, name: data.name, expiresAt: Date.now() + 24 * 60 * 60 * 1000 };
  localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
  return data;
}

// ── Check active session ──────────────────────────────────────
export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION));
    if (s && s.expiresAt > Date.now()) return s;
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    return null;
  } catch { return null; }
}

// ── Logout ────────────────────────────────────────────────────
export function logout() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}
