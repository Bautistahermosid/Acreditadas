import React, { useRef } from 'react';
import { Search } from 'lucide-react';

export default function Header({ searchTerm, setSearchTerm, onLogoClick, onEditClick, session, onLogout }) {
  const clickCount = useRef(0);
  const clickTimer = useRef(null);

  // 5 rapid clicks on logo → open unified entry modal
  const handleLogoClick = (e) => {
    e.preventDefault();
    clickCount.current += 1;
    clearTimeout(clickTimer.current);
    if (clickCount.current >= 5) {
      clickCount.current = 0;
      onLogoClick();
    } else {
      clickTimer.current = setTimeout(() => { clickCount.current = 0; }, 1200);
    }
  };

  return (
    <header className="header-wrapper">
      {/* Skip Link for Accessibility Agents */}
      <a href="#portada" className="skip-link">
        Omitir al contenido principal
      </a>

      <div className="header-container">
        {/* Logo — 5 clicks = entry modal */}
        <a
          href="/"
          className="logo-container"
          onClick={handleLogoClick}
          title="Acreditadas"
        >
          <img
            src="/Logo_nuevo_acreditadas.png"
            alt="Acreditadas logo"
            style={{ height: '36px', width: 'auto', borderRadius: '3px', filter: 'sepia(12%)' }}
          />
          <span>Acreditadas</span>
        </a>

        {/* Navigation Menu */}
        <nav className="header-nav" aria-label="Navegación de secciones">
          <a href="#portada" className="nav-link">Portada</a>
          <a href="#noticias" className="nav-link">Noticias</a>
          <a href="#quienes-somos" className="nav-link">Equipo</a>
          <a href="#conectate" className="nav-link">Redes</a>
        </nav>

        {/* Search */}
        <div className="search-capsule">
          <Search size={16} style={{ color: 'var(--ink-faint)', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Buscar noticias..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Session indicator (only when logged in as redactor) */}
        {session && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{
              fontFamily: 'var(--font-sans)', fontSize: '0.72rem', fontWeight: 600,
              letterSpacing: '0.06em', textTransform: 'uppercase',
              background: 'var(--kraft-dark)', color: 'var(--ink)',
              padding: '0.3rem 0.8rem', borderRadius: '12px',
              border: '1px solid var(--cream-border)',
              whiteSpace: 'nowrap',
            }}>
              ✦ {session.name.split(' ')[0]}
            </span>
            <button
              className="btn btn-primary"
              onClick={onEditClick}
              title="Redactar / Editar Notas"
              style={{ padding: '0.4rem 0.7rem', fontSize: '0.72rem', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}
            >
              ✍️ Redactar
            </button>
            <button
              className="btn"
              onClick={onLogout}
              title="Cerrar sesión"
              style={{ padding: '0.4rem 0.7rem', fontSize: '0.72rem', letterSpacing: '0.06em' }}
            >
              Salir
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
