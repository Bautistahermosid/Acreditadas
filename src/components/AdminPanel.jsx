import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Shield, KeyRound, PenLine, Users } from 'lucide-react';
import { listUsers, updateUserProfile, adminAction } from '../auth';
import { supabase } from '../supabaseClient';
import { initialNews } from '../data/initialData';

export default function AdminPanel({ isOpen, onClose, session, onOpenCreator }) {
  const [users,       setUsers]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [msg,         setMsg]         = useState('');
  const [busy,        setBusy]        = useState(false);
  const [pwDrafts,    setPwDrafts]    = useState({});
  const [migrated,    setMigrated]    = useState(null);

  // New user form
  const [newUser, setNewUser] = useState({ username: '', password: '', name: '' });

  const isAdmin = !!session?.isAdmin;

  const flash = text => {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  };

  const refresh = () => listUsers()
    .then(setUsers)
    .catch(err => {
      console.error(err);
      flash('⚠ No se pudo cargar la lista de redactores.');
    })
    .finally(() => setLoading(false));

  useEffect(() => {
    if (isOpen && isAdmin) refresh();
  }, [isOpen, isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isOpen) return null;

  // Runs an admin action and reports the result
  const run = async (fn, okText) => {
    setBusy(true);
    try {
      await fn();
      if (okText) flash(okText);
      await refresh();
    } catch (err) {
      flash(`⚠ ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleClose = () => {
    setNewUser({ username: '', password: '', name: '' });
    setPwDrafts({});
    setMigrated(null);
    setMsg('');
    onClose();
  };

  const handleUpdateUser = (idx, field, value) => {
    setUsers(users.map((u, i) => i === idx ? { ...u, [field]: value } : u));
  };

  const handleSaveProfile = u => run(
    () => updateUserProfile(u.id, { name: u.name.trim(), is_admin: u.is_admin }),
    `✔ ${u.name} actualizado.`,
  );

  const handleSetPassword = u => run(async () => {
    await adminAction('set_password', { user_id: u.id, password: pwDrafts[u.id] || '' });
    setPwDrafts(p => ({ ...p, [u.id]: '' }));
  }, `✔ Contraseña de ${u.name} cambiada.`);

  const handleDeleteUser = u => {
    if (!window.confirm(`¿Eliminar la cuenta de ${u.name}? No va a poder entrar más.`)) return;
    run(() => adminAction('delete', { user_id: u.id }), `✔ ${u.name} eliminado.`);
  };

  const handleAddUser = () => run(async () => {
    await adminAction('create', newUser);
    setNewUser({ username: '', password: '', name: '' });
  }, '✔ Redactor creado.');

  const handleMigrate = () => run(async () => {
    const { results } = await adminAction('migrate');
    setMigrated(results);
  }, '✔ Migración terminada.');

  const inputStyle = {
    fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
    padding: '0.5rem 0.75rem', borderRadius: '3px',
    border: '1.5px solid var(--cream-border)',
    background: 'var(--kraft-light)', color: 'var(--ink)', outline: 'none',
    width: '100%',
  };

  const labelStyle = { fontFamily: 'var(--font-sans)', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '0.25rem' };
  const sectionTitle = { fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '0.85rem' };

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(30,20,10,0.6)',
        backdropFilter: 'blur(10px)',
        zIndex: 300,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1.5rem',
      }}
      onClick={e => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div style={{
        background: 'var(--paper)', border: '1px solid var(--cream-border)',
        borderRadius: '8px',
        boxShadow: '14px 14px 0 rgba(0,0,0,0.1)',
        width: '100%', maxWidth: '520px',
        maxHeight: '90vh', overflowY: 'auto',
        padding: '2rem',
        position: 'relative',
      }}>
        {/* Tape */}
        <div style={{
          position: 'absolute', top: '-11px', left: '40px',
          width: '60px', height: '22px',
          background: 'rgba(230,215,175,0.82)',
          borderRadius: '0 0 8px 8px',
          transform: 'rotate(3deg)',
          boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
        }} />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <Shield size={18} color="var(--amber-dark)" />
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', fontWeight: 700 }}>Panel de Administración</h2>
            </div>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.75rem', color: 'var(--ink-muted)', letterSpacing: '0.04em' }}>
              Gestión de accesos de redactores
            </p>
          </div>
          <button onClick={handleClose} style={{
            width: '32px', height: '32px', borderRadius: '3px',
            background: 'var(--kraft)', border: '1.5px solid var(--cream-border)',
            display: 'grid', placeItems: 'center', cursor: 'pointer',
            transition: 'all 0.2s', flexShrink: 0,
          }}
            onMouseEnter={e => e.currentTarget.style.transform = 'rotate(90deg)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'rotate(0deg)'}
          >
            <X size={14} />
          </button>
        </div>

        {!isAdmin ? (
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: '#991B1B' }}>
            Necesitás iniciar sesión con una cuenta de administrador.
          </p>
        ) : (
          <>
            <button className="btn" onClick={onOpenCreator} style={{ width: '100%', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <PenLine size={14}/> Escribir o editar notas
            </button>

            {msg && <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: msg.startsWith('✔') ? '#15803D' : '#991B1B', textAlign: 'center', marginBottom: '1rem' }}>{msg}</div>}

            {/* ── Migration results (shown once) ── */}
            {migrated && (
              <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#FEF9C3', border: '1px solid #FDE68A', borderLeft: '4px solid #CA8A04', borderRadius: '3px', fontFamily: 'var(--font-sans)', fontSize: '0.8rem' }}>
                <strong>Contraseñas nuevas — copialas ahora, no se vuelven a mostrar:</strong>
                {migrated.length === 0 && <div style={{ marginTop: '0.5rem' }}>No había redactores para migrar.</div>}
                <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem' }}>
                  {migrated.map(r => (
                    <li key={r.username}>
                      {r.name} — <code>{r.username}</code>: {r.password ? <code>{r.password}</code> : <span style={{ color: '#991B1B' }}>{r.error}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* ── User list ── */}
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={sectionTitle}>Redactores autorizados</h3>
              {loading && <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Cargando…</p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {users.map((u, idx) => (
                  <div key={u.id} style={{
                    background: 'var(--kraft-light)', border: '1px solid var(--cream-border)',
                    borderRadius: '4px', padding: '0.85rem',
                    borderLeft: `5px solid ${u.is_admin ? 'var(--amber-dark)' : 'var(--amber)'}`,
                  }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={labelStyle}>Nombre visible</div>
                        <input style={inputStyle} value={u.name} onChange={e => handleUpdateUser(idx, 'name', e.target.value)} placeholder="Nombre" />
                      </div>
                      <div>
                        <div style={labelStyle}>Usuario</div>
                        <input style={{ ...inputStyle, opacity: 0.7 }} value={u.username} readOnly />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                      <label style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem', cursor: u.id === session.id ? 'not-allowed' : 'pointer' }}>
                        <input type="checkbox" checked={u.is_admin} disabled={u.id === session.id} onChange={e => handleUpdateUser(idx, 'is_admin', e.target.checked)} />
                        Administrador
                      </label>
                      <button className="btn" disabled={busy} onClick={() => handleSaveProfile(u)} style={{ marginLeft: 'auto', fontSize: '0.75rem', padding: '0.35rem 0.7rem' }}>
                        ✔ Guardar
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
                      <div style={{ flex: 1 }}>
                        <div style={labelStyle}>Nueva contraseña</div>
                        <input
                          type="password"
                          style={inputStyle}
                          value={pwDrafts[u.id] || ''}
                          onChange={e => setPwDrafts(p => ({ ...p, [u.id]: e.target.value }))}
                          placeholder="mínimo 8 caracteres"
                          autoComplete="new-password"
                        />
                      </div>
                      <button
                        className="btn"
                        title="Cambiar contraseña"
                        disabled={busy || (pwDrafts[u.id] || '').length < 8}
                        onClick={() => handleSetPassword(u)}
                        style={{ flexShrink: 0, opacity: (pwDrafts[u.id] || '').length < 8 ? 0.5 : 1 }}
                      >
                        <KeyRound size={14}/>
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u)}
                        title="Eliminar redactor"
                        disabled={busy || u.id === session.id}
                        style={{
                          marginBottom: '1px',
                          width: '34px', height: '34px', borderRadius: '3px',
                          background: u.id === session.id ? 'var(--kraft)' : '#FEE2E2',
                          border: `1.5px solid ${u.id === session.id ? 'var(--cream-border)' : '#FECACA'}`,
                          display: 'grid', placeItems: 'center', cursor: u.id === session.id ? 'not-allowed' : 'pointer',
                          opacity: u.id === session.id ? 0.4 : 1, flexShrink: 0,
                          transition: 'all 0.2s',
                        }}
                      >
                        <Trash2 size={14} color={u.id === session.id ? 'var(--ink-faint)' : '#DC2626'} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Add new user ── */}
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--kraft)', borderRadius: '4px', border: '1px dashed var(--cream-border)' }}>
              <h3 style={{ ...sectionTitle, marginBottom: '0.75rem' }}>
                <Plus size={12} style={{ display: 'inline', marginRight: '0.3rem' }} />
                Agregar redactor
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input style={inputStyle} placeholder="Nombre visible" value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))} />
                <input style={inputStyle} placeholder="usuario" value={newUser.username} onChange={e => setNewUser(p => ({ ...p, username: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input style={{ ...inputStyle, flex: 1 }} type="password" autoComplete="new-password" placeholder="contraseña (mín. 8)" value={newUser.password} onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} />
                <button
                  className="btn btn-primary"
                  onClick={handleAddUser}
                  disabled={busy || !newUser.username || newUser.password.length < 8 || !newUser.name}
                  style={{ flexShrink: 0, opacity: (!newUser.username || newUser.password.length < 8 || !newUser.name) ? 0.5 : 1 }}
                >
                  <Plus size={14}/> Agregar
                </button>
              </div>
            </div>

            {/* ── One-time migration from the old "users" table ── */}
            <details style={{ marginTop: '1rem', borderTop: '1px dashed var(--cream-border)', paddingTop: '1rem' }}>
              <summary style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Users size={12}/> Migrar redactores del sistema viejo
              </summary>
              <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--ink-muted)', margin: '0.75rem 0' }}>
                Crea las cuentas de los redactores anteriores con contraseñas nuevas al azar. Se hace una sola vez.
              </p>
              <button className="btn" disabled={busy} onClick={handleMigrate}>
                <Users size={14}/> Migrar ahora
              </button>
            </details>

            {/* ── Seed test news ── */}
            <div style={{ marginTop: '1.25rem', borderTop: '1px dashed var(--cream-border)', paddingTop: '1rem' }}>
              <button
                type="button"
                className="btn"
                style={{ width: '100%', justifyContent: 'center', backgroundColor: 'var(--amber-light)', fontFamily: 'var(--font-sans)', fontSize: '0.75rem' }}
                onClick={async () => {
                  if (window.confirm('¿Quieres restaurar las 5 noticias de prueba por defecto en la base de datos?')) {
                    const seeded = initialNews.map((n, idx) => ({
                      ...n,
                      position: initialNews.length - idx
                    }));
                    const { error } = await supabase.from('news').insert(seeded);
                    if (error) {
                      alert('Error al restaurar noticias: ' + error.message);
                    } else {
                      alert('Noticias de prueba restauradas con éxito. Por favor recarga la página.');
                      window.location.reload();
                    }
                  }
                }}
              >
                🔄 Restaurar noticias de prueba
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
