import React, { useState } from 'react';
import { X, Plus, Trash2, Shield, Eye, EyeOff, KeyRound } from 'lucide-react';
import { getUsers, saveUsers, getAdminPassword, setAdminPassword } from '../auth';
import { supabase } from '../supabaseClient';
import { initialNews } from '../data/initialData';

export default function AdminPanel({ isOpen, onClose }) {
  const [adminPwInput, setAdminPwInput]   = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [authError,     setAuthError]     = useState('');
  const [users,         setUsers]         = useState([]);
  const [showPws,       setShowPws]       = useState({});
  const [newAdminPw,    setNewAdminPw]    = useState('');
  const [newAdminPw2,   setNewAdminPw2]   = useState('');
  const [adminPwMsg,    setAdminPwMsg]    = useState('');
  const [saveMsg,       setSaveMsg]       = useState('');

  // New user form
  const [newUser, setNewUser] = useState({ username: '', password: '', name: '' });

  if (!isOpen) return null;

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    try {
      const adminPw = await getAdminPassword();
      if (adminPwInput === adminPw) {
        setAuthenticated(true);
        const dbUsers = await getUsers();
        setUsers(dbUsers);
        setAuthError('');
      } else {
        setAuthError('Contraseña de administrador incorrecta.');
      }
    } catch (err) {
      console.error(err);
      setAuthError('Error al conectar con la base de datos.');
    }
  };

  const handleClose = () => {
    setAdminPwInput('');
    setAuthenticated(false);
    setAuthError('');
    setNewUser({ username: '', password: '', name: '' });
    setNewAdminPw('');
    setNewAdminPw2('');
    setAdminPwMsg('');
    setSaveMsg('');
    setShowPws({});
    onClose();
  };

  const handleUpdateUser = (idx, field, value) => {
    const updated = users.map((u, i) => i === idx ? { ...u, [field]: value } : u);
    setUsers(updated);
  };

  const handleDeleteUser = (idx) => {
    if (users.length <= 1) return; // keep at least 1
    setUsers(users.filter((_, i) => i !== idx));
  };

  const handleAddUser = () => {
    if (!newUser.username.trim() || !newUser.password.trim() || !newUser.name.trim()) return;
    if (users.find(u => u.username.toLowerCase() === newUser.username.toLowerCase())) {
      setSaveMsg('⚠ Ese nombre de usuario ya existe.');
      return;
    }
    setUsers([...users, { ...newUser, username: newUser.username.trim().toLowerCase() }]);
    setNewUser({ username: '', password: '', name: '' });
  };

  const handleSaveUsers = async () => {
    await saveUsers(users);
    setSaveMsg('✔ Cambios guardados correctamente.');
    setTimeout(() => setSaveMsg(''), 3000);
  };

  const handleChangeAdminPw = async (e) => {
    e.preventDefault();
    if (!newAdminPw.trim()) { setAdminPwMsg('⚠ La contraseña no puede estar vacía.'); return; }
    if (newAdminPw !== newAdminPw2) { setAdminPwMsg('⚠ Las contraseñas no coinciden.'); return; }
    await setAdminPassword(newAdminPw);
    setNewAdminPw(''); setNewAdminPw2('');
    setAdminPwMsg('✔ Contraseña de admin actualizada.');
    setTimeout(() => setAdminPwMsg(''), 3000);
  };

  const toggleShowPw = (key) => setShowPws(p => ({ ...p, [key]: !p[key] }));

  const inputStyle = {
    fontFamily: 'var(--font-sans)', fontSize: '0.85rem',
    padding: '0.5rem 0.75rem', borderRadius: '3px',
    border: '1.5px solid var(--cream-border)',
    background: 'var(--kraft-light)', color: 'var(--ink)', outline: 'none',
    width: '100%',
  };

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

        {/* ── Step 1: Admin password gate ── */}
        {!authenticated ? (
          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
              Ingresá la contraseña de administrador para continuar:
            </p>
            <div style={{ position: 'relative' }}>
              <input
                type={showPws['admin'] ? 'text' : 'password'}
                style={inputStyle}
                placeholder="Contraseña de admin"
                value={adminPwInput}
                onChange={e => { setAdminPwInput(e.target.value); setAuthError(''); }}
                autoFocus
              />
              <button type="button" onClick={() => toggleShowPw('admin')} style={{
                position: 'absolute', right: '0.65rem', top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-faint)',
              }}>
                {showPws['admin'] ? <EyeOff size={14}/> : <Eye size={14}/>}
              </button>
            </div>
            {authError && (
              <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', borderLeft: '4px solid #DC2626', borderRadius: '3px', padding: '0.55rem 0.85rem', fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: '#991B1B' }}>
                {authError}
              </div>
            )}
            <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center', padding: '0.65rem' }}>
              <Shield size={14}/> Acceder al panel
            </button>
          </form>
        ) : (
          <>
            {/* ── User list ── */}
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '0.85rem' }}>
                Redactores autorizados
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {users.map((u, idx) => (
                  <div key={idx} style={{
                    background: 'var(--kraft-light)', border: '1px solid var(--cream-border)',
                    borderRadius: '4px', padding: '0.85rem',
                    borderLeft: '5px solid var(--amber)',
                  }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Nombre visible</div>
                        <input style={inputStyle} value={u.name} onChange={e => handleUpdateUser(idx, 'name', e.target.value)} placeholder="Nombre" />
                      </div>
                      <div>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Usuario</div>
                        <input style={inputStyle} value={u.username} onChange={e => handleUpdateUser(idx, 'username', e.target.value)} placeholder="usuario" />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>Contraseña</div>
                        <div style={{ position: 'relative' }}>
                          <input
                            type={showPws[`pw_${idx}`] ? 'text' : 'password'}
                            style={{ ...inputStyle, paddingRight: '2.2rem' }}
                            value={u.password}
                            onChange={e => handleUpdateUser(idx, 'password', e.target.value)}
                            placeholder="contraseña"
                          />
                          <button type="button" onClick={() => toggleShowPw(`pw_${idx}`)} style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-faint)' }}>
                            {showPws[`pw_${idx}`] ? <EyeOff size={13}/> : <Eye size={13}/>}
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteUser(idx)}
                        title="Eliminar redactor"
                        disabled={users.length <= 1}
                        style={{
                          alignSelf: 'flex-end', marginBottom: '1px',
                          width: '34px', height: '34px', borderRadius: '3px',
                          background: users.length <= 1 ? 'var(--kraft)' : '#FEE2E2',
                          border: `1.5px solid ${users.length <= 1 ? 'var(--cream-border)' : '#FECACA'}`,
                          display: 'grid', placeItems: 'center', cursor: users.length <= 1 ? 'not-allowed' : 'pointer',
                          opacity: users.length <= 1 ? 0.4 : 1, flexShrink: 0,
                          transition: 'all 0.2s',
                        }}
                      >
                        <Trash2 size={14} color={users.length <= 1 ? 'var(--ink-faint)' : '#DC2626'} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Add new user ── */}
            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--kraft)', borderRadius: '4px', border: '1px dashed var(--cream-border)' }}>
              <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '0.75rem' }}>
                <Plus size={12} style={{ display: 'inline', marginRight: '0.3rem' }} />
                Agregar redactor
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input style={inputStyle} placeholder="Nombre visible" value={newUser.name} onChange={e => setNewUser(p => ({ ...p, name: e.target.value }))} />
                <input style={inputStyle} placeholder="usuario" value={newUser.username} onChange={e => setNewUser(p => ({ ...p, username: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input style={{ ...inputStyle, flex: 1 }} type="password" placeholder="contraseña" value={newUser.password} onChange={e => setNewUser(p => ({ ...p, password: e.target.value }))} />
                <button
                  className="btn btn-primary"
                  onClick={handleAddUser}
                  disabled={!newUser.username || !newUser.password || !newUser.name}
                  style={{ flexShrink: 0, opacity: (!newUser.username || !newUser.password || !newUser.name) ? 0.5 : 1 }}
                >
                  <Plus size={14}/> Agregar
                </button>
              </div>
            </div>

            {/* Save users */}
            <button className="btn btn-primary" onClick={handleSaveUsers} style={{ width: '100%', justifyContent: 'center', marginBottom: '0.5rem' }}>
              ✔ Guardar cambios de redactores
            </button>
            {saveMsg && <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: saveMsg.startsWith('✔') ? '#15803D' : '#991B1B', textAlign: 'center', marginBottom: '1rem' }}>{saveMsg}</div>}

            {/* ── Change admin password ── */}
            <details style={{ marginTop: '1rem', borderTop: '1px dashed var(--cream-border)', paddingTop: '1rem' }}>
              <summary style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <KeyRound size={12}/> Cambiar contraseña de administrador
              </summary>
              <form onSubmit={handleChangeAdminPw} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.85rem' }}>
                <input type="password" style={inputStyle} placeholder="Nueva contraseña de admin" value={newAdminPw} onChange={e => { setNewAdminPw(e.target.value); setAdminPwMsg(''); }} />
                <input type="password" style={inputStyle} placeholder="Repetir contraseña" value={newAdminPw2} onChange={e => { setNewAdminPw2(e.target.value); setAdminPwMsg(''); }} />
                <button type="submit" className="btn" style={{ alignSelf: 'flex-start' }}>
                  <KeyRound size={14}/> Actualizar contraseña admin
                </button>
                {adminPwMsg && <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: adminPwMsg.startsWith('✔') ? '#15803D' : '#991B1B' }}>{adminPwMsg}</div>}
              </form>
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
