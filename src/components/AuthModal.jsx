import React, { useState } from 'react';
import { X, Lock, User, Eye, EyeOff, Scissors } from 'lucide-react';
import { login, getAdminPassword } from '../auth';

export default function AuthModal({ isOpen, onClose, onRedactorSuccess, onAdminSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // ── 1. Check admin credentials (username: "admin") ──
      const adminPw = await getAdminPassword();
      if (username.trim().toLowerCase() === 'admin' && password === adminPw) {
        setLoading(false);
        setUsername(''); setPassword('');
        onAdminSuccess();
        return;
      }

      // ── 2. Check redactor credentials ──
      const user = await login(username, password);
      setLoading(false);
      if (user) {
        setUsername(''); setPassword('');
        onRedactorSuccess(user);
        return;
      }

      setError('Usuario o contraseña incorrectos.');
    } catch (err) {
      setLoading(false);
      console.error(err);
      setError('Error al conectar con la base de datos.');
    }
  };

  const handleClose = () => {
    setUsername(''); setPassword(''); setError('');
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(30,20,10,0.58)',
        backdropFilter: 'blur(9px)',
        zIndex: 200,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1.5rem',
      }}
      onClick={e => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div style={{
        background: 'var(--paper)',
        border: '1px solid var(--cream-border)',
        borderRadius: '8px',
        boxShadow: '14px 14px 0 rgba(0,0,0,0.09)',
        width: '100%', maxWidth: '390px',
        padding: '2.5rem 2.25rem',
        position: 'relative',
        transform: 'rotate(-0.4deg)',
      }}>
        {/* Tape decoration */}
        <div style={{
          position: 'absolute', top: '-12px', left: '50%',
          transform: 'translateX(-50%) rotate(-2deg)',
          width: '68px', height: '23px',
          background: 'rgba(230,215,175,0.82)',
          borderRadius: '0 0 8px 8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
        }} />

        {/* Close */}
        <button onClick={handleClose} style={{
          position: 'absolute', top: '1rem', right: '1rem',
          width: '30px', height: '30px', borderRadius: '3px',
          background: 'var(--kraft)', border: '1.5px solid var(--cream-border)',
          display: 'grid', placeItems: 'center', cursor: 'pointer',
          transition: 'transform 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.transform = 'rotate(90deg)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'rotate(0deg)'}
        >
          <X size={14} />
        </button>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '50px', height: '50px', borderRadius: '50%',
            background: 'var(--kraft-dark)',
            display: 'grid', placeItems: 'center',
            margin: '0 auto 1rem',
            border: '2px solid var(--cream-border)',
            boxShadow: '3px 3px 0 rgba(0,0,0,0.1)',
          }}>
            <Scissors size={20} color="var(--amber-dark)" />
          </div>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.55rem', fontWeight: 700, marginBottom: '0.3rem' }}>
            Acreditadas
          </h2>
          <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.77rem', color: 'var(--ink-muted)', letterSpacing: '0.05em' }}>
            Acceso exclusivo para el equipo
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-group">
            <label htmlFor="au">Usuario</label>
            <div style={{ position: 'relative' }}>
              <User size={14} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-faint)' }} />
              <input
                id="au" type="text" className="form-control"
                style={{ paddingLeft: '2.3rem' }}
                placeholder="tu usuario"
                value={username}
                onChange={e => { setUsername(e.target.value); setError(''); }}
                autoFocus autoComplete="username"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="ap">Contraseña</label>
            <div style={{ position: 'relative' }}>
              <Lock size={14} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-faint)' }} />
              <input
                id="ap"
                type={showPw ? 'text' : 'password'}
                className="form-control"
                style={{ paddingLeft: '2.3rem', paddingRight: '2.4rem' }}
                placeholder="tu contraseña"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(''); }}
                autoComplete="current-password"
              />
              <button type="button" onClick={() => setShowPw(v => !v)} style={{
                position: 'absolute', right: '0.7rem', top: '50%', transform: 'translateY(-50%)',
                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-faint)', padding: '2px',
              }}>
                {showPw ? <EyeOff size={14}/> : <Eye size={14}/>}
              </button>
            </div>
          </div>

          {error && (
            <div style={{
              background: '#FEE2E2', border: '1px solid #FECACA', borderLeft: '4px solid #DC2626',
              borderRadius: '3px', padding: '0.55rem 0.85rem',
              fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: '#991B1B',
            }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary"
            disabled={loading || !username || !password}
            style={{
              width: '100%', justifyContent: 'center', marginTop: '0.25rem', padding: '0.72rem',
              fontSize: '0.86rem', letterSpacing: '0.1em',
              opacity: (loading || !username || !password) ? 0.55 : 1,
              cursor: (loading || !username || !password) ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? '✦ Verificando...' : '✦ Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
}
