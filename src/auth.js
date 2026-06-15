// ── Auth helpers ─────────────────────────────────────────────
// Default users bootstrapped on first load (stored in localStorage)
const DEFAULT_USERS = [
  { username: 'bauti', password: 'acreditadas1', name: 'Bauti Casales' },
];

const DEFAULT_ADMIN_PASSWORD = 'admin2026';

const STORAGE_KEYS = {
  USERS:    'acreditadas_users',
  SESSION:  'acreditadas_session',
  ADMIN_PW: 'acreditadas_admin_pw',
};

// ── Init: seed users if first time ───────────────────────────
export function initAuth() {
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ADMIN_PW)) {
    localStorage.setItem(STORAGE_KEYS.ADMIN_PW, DEFAULT_ADMIN_PASSWORD);
  }
}

// ── Get users ─────────────────────────────────────────────────
export function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || DEFAULT_USERS;
  } catch { return DEFAULT_USERS; }
}

// ── Save users ────────────────────────────────────────────────
export function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

// ── Get / set admin password ─────────────────────────────────
export function getAdminPassword() {
  return localStorage.getItem(STORAGE_KEYS.ADMIN_PW) || DEFAULT_ADMIN_PASSWORD;
}
export function setAdminPassword(pw) {
  localStorage.setItem(STORAGE_KEYS.ADMIN_PW, pw);
}

// ── Login: returns user object or null ───────────────────────
export function login(username, password) {
  const users = getUsers();
  const user  = users.find(
    u => u.username.toLowerCase() === username.toLowerCase().trim()
      && u.password === password
  );
  if (user) {
    const session = { username: user.username, name: user.name, expiresAt: Date.now() + 24 * 60 * 60 * 1000 };
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(session));
    return user;
  }
  return null;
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
