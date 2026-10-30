import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Header from './components/Header';
import BentoGrid from './components/BentoGrid';
import ArticleView from './components/ArticleView';
import { initialNews } from './data/initialData';
import { getSession, onSessionChange, logout } from './auth';
import { supabase } from './supabaseClient';
import { toPlainText } from './utils/richContent';

const CardCreator = lazy(() => import('./components/CardCreator'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const InstagramIcon = ({ size = 18, color = 'currentColor' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const TikTokIcon = ({ size = 18, color = 'currentColor' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
  </svg>
);

// ── Scroll Reveal Hook ────────────────────────────
function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) el.classList.add('visible'); },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

function Reveal({ children, style, className = '', ...props }) {
  const ref = useReveal();
  return <div ref={ref} className={`reveal ${className}`} style={style} {...props}>{children}</div>;
}

// ── Dynamic date in Spanish ───────────────────────
function getSpanishDate() {
  const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const d = new Date();
  return `✂️ edición · ${d.getDate()} de ${months[d.getMonth()]}, ${d.getFullYear()}`;
}

export default function App() {
  const [newsList, setNewsList]   = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchTerm, setSearchTerm]             = useState('');
  const [isCreatorOpen, setIsCreatorOpen]       = useState(false);
  const [selectedNews, setSelectedNews]         = useState(null);
  const [isAuthOpen,   setIsAuthOpen]           = useState(false);
  const [isAdminOpen,  setIsAdminOpen]          = useState(false);
  const [session,      setSession]              = useState(null);
  const [filterDate,   setFilterDate]           = useState(null);

  const categories = ['Todos', 'Fútbol', 'Básquet', 'Tenis', 'Fórmula 1', 'Rugby', 'Hockey', 'Futsal'];

  // Restore session + follow logins, logouts and expirations
  useEffect(() => {
    getSession().then(setSession);
    return onSessionChange(setSession);
  }, []);

  const handleLogoClick = () => {
    if (!session)              setIsAuthOpen(true);
    else if (session.isAdmin)  setIsAdminOpen(true);
    else                       setIsCreatorOpen(true);
  };

  const handleLogout = async () => {
    await logout();
    setSession(null);
  };

  useEffect(() => {
    async function loadNews() {
      try {
        const { data, error } = await supabase
          .from('news')
          .select('*')
          .order('position', { ascending: false });
          
        if (error) {
          console.error('Error fetching news from Supabase:', error);
          setNewsList([]);
        } else {
          setNewsList(data || []);
        }
      } catch (e) {
        console.error('Failed to load news:', e);
        setNewsList([]);
      }
    }
    loadNews();
  }, []);

  const filteredNews = newsList.filter(item => {
    const matchCat = selectedCategory === 'Todos' || item.category.toLowerCase() === selectedCategory.toLowerCase();
    const q = searchTerm.toLowerCase();
    const matchSearch = !q ||
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.author.toLowerCase().includes(q) ||
      toPlainText(item.content).toLowerCase().includes(q);
      
    let matchDate = true;
    if (filterDate) {
      // Determine date from created_at or extract timestamp from ID
      const dateVal = item.created_at 
        ? new Date(item.created_at) 
        : (item.id.startsWith('news-') && !isNaN(item.id.replace('news-', '')) 
            ? new Date(parseInt(item.id.replace('news-', ''), 10)) 
            : new Date());
      matchDate = dateVal.getFullYear() === filterDate.getFullYear() &&
                  dateVal.getMonth() === filterDate.getMonth() &&
                  dateVal.getDate() === filterDate.getDate();
    }
    
    return matchCat && matchSearch && matchDate;
  });

  const handlePublish = async newNote => {
    const maxPos = newsList.length > 0 ? Math.max(...newsList.map(n => n.position || 0)) : 0;
    const noteToInsert = {
      ...newNote,
      position: maxPos + 1
    };
    
    // Optimistic update
    const updated = [noteToInsert, ...newsList];
    setNewsList(updated);
    
    const { error } = await supabase
      .from('news')
      .insert([noteToInsert]);
      
    if (error) {
      console.error('Error saving news to Supabase:', error);
      alert('Error de conexión al publicar. Los cambios podrían no persistir.');
    }
  };

  const handleUpdateNews = async updatedNote => {
    // Optimistic update
    const updated = newsList.map(item =>
      item.id === updatedNote.id ? updatedNote : item
    );
    setNewsList(updated);
    
    const { error } = await supabase
      .from('news')
      .update(updatedNote)
      .eq('id', updatedNote.id);
      
    if (error) {
      console.error('Error updating news in Supabase:', error);
      alert('Error de conexión al actualizar la nota. Los cambios podrían no persistir.');
    }
  };

  const formatSpanishDate = (date) => {
    if (!date) return '';
    const str = date.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const handlePrevDay = () => {
    const current = filterDate || new Date();
    const prev = new Date(current);
    prev.setDate(current.getDate() - 1);
    setFilterDate(prev);
  };

  const handleNextDay = () => {
    const current = filterDate || new Date();
    const next = new Date(current);
    next.setDate(current.getDate() + 1);
    setFilterDate(next);
  };

  const handleClearDateFilter = () => {
    setFilterDate(null);
  };

  const handleDeleteNews = async (id) => {
    // Optimistic update
    const updated = newsList.filter(item => item.id !== id);
    setNewsList(updated);
    
    const { error } = await supabase
      .from('news')
      .delete()
      .eq('id', id);
      
    if (error) {
      console.error('Error deleting news from Supabase:', error);
      alert('Error de conexión al eliminar. Los cambios podrían no persistir.');
    }
  };

  const handleReorderNews = async (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= newsList.length) return;
    
    const updated = [...newsList];
    const itemA = updated[fromIdx];
    const itemB = updated[toIdx];
    
    // Swap position values
    const tempPos = itemA.position;
    itemA.position = itemB.position;
    itemB.position = tempPos;
    
    // Update local state immediately
    updated[fromIdx] = itemB;
    updated[toIdx] = itemA;
    setNewsList(updated);
    
    // Save to database
    const { error: errA } = await supabase.from('news').update({ position: itemA.position }).eq('id', itemA.id);
    const { error: errB } = await supabase.from('news').update({ position: itemB.position }).eq('id', itemB.id);
    
    if (errA || errB) {
      console.error('Error reordering in Supabase:', errA || errB);
    }
  };

  const handleSetFeatured = async (id) => {
    // Optimistic update
    const updated = newsList.map(item => ({
      ...item,
      isFeatured: item.id === id
    }));
    setNewsList(updated);
    
    // Save to database
    const { error: errA } = await supabase.from('news').update({ isFeatured: false }).neq('id', id);
    const { error: errB } = await supabase.from('news').update({ isFeatured: true }).eq('id', id);
    
    if (errA || errB) {
      console.error('Error setting featured in Supabase:', errA || errB);
    }
  };

  const handleCardResize = async (id, newGridSpan) => {
    // Optimistic update
    const updated = newsList.map(item =>
      item.id === id ? { ...item, gridSpan: newGridSpan } : item
    );
    setNewsList(updated);
    
    // Save to database
    const { error } = await supabase
      .from('news')
      .update({ gridSpan: newGridSpan })
      .eq('id', id);
      
    if (error) {
      console.error('Error updating gridSpan in Supabase:', error);
      alert('Error de conexión al cambiar el tamaño. Los cambios podrían no persistir.');
    }
  };


  const handleCardClick = async news => {
    const newReads = (news.reads || 0) + 1;
    
    // Optimistic update
    const updated = newsList.map(item =>
      item.id === news.id ? { ...item, reads: newReads } : item
    );
    setNewsList(updated);
    setSelectedNews(updated.find(item => item.id === news.id));
    
    // Save to database (RPC: visitors may only add one read, not edit the note)
    const { error } = await supabase.rpc('increment_reads', { news_id: news.id });
      
    if (error) console.error('Error incrementing reads in Supabase:', error);
  };

  // Featured: marked as featured, or first "wide" card, or first news item
  const featuredNews = filteredNews.find(n => n.isFeatured) || filteredNews.find(n => n.gridSpan === 'wide') || filteredNews[0];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── FIXED HEADER (floats over video) ───────── */}
      <Header
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onLogoClick={handleLogoClick}
        onEditClick={() => setIsCreatorOpen(true)}
        session={session}
        onLogout={handleLogout}
      />

      {/* ── FULLSCREEN VIDEO HERO ─────────────────── */}
      <section className="video-hero" aria-label="Intro Acreditadas">
        <video autoPlay muted loop playsInline preload="none">
          <source src="/Acreditadas_animacion.mp4" type="video/mp4" />
        </video>
        <div className="scroll-cta">
          <span>Scrollear</span>
          <div className="scroll-cta-arrow" />
        </div>
      </section>

      {/* ── STICKY HEADER (after video) ──────────── */}

      {/* ── MAIN CONTENT (kraft paper sheet) ──────── */}
      <main style={{ flexGrow: 1, padding: '1.5rem 1.25rem 3rem' }}>
        <div className="page-container">

          {/* Featured Story */}
          {featuredNews && (
            <Reveal>
              <div id="portada" className="featured-collage" onClick={() => handleCardClick(featuredNews)} style={{ cursor: 'pointer' }}>
                <div className="tape" style={{ width: '72px', left: '60px' }} />
                <div className="tape" style={{ width: '55px', left: '72%', transform: 'rotate(4deg)' }} />
                <div className="featured-text">
                  <div className="featured-meta">★ PORTADA · EXCLUSIVA</div>
                  <h2>{featuredNews.title}</h2>
                  <p style={{ margin: '0.6rem 0', fontWeight: 500, fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                    Por {featuredNews.author} · {featuredNews.category}
                  </p>
                  <p style={{ fontSize: '0.92rem', lineHeight: 1.5, color: 'var(--ink)' }}>{featuredNews.subtitle}</p>
                  <span className="read-more" style={{ display: 'inline-block', marginTop: '1rem' }}>
                    ✦ Leer nota completa →
                  </span>
                </div>
                {featuredNews.image && (
                  <div
                    className="featured-img"
                    style={{ backgroundImage: `url('${featuredNews.image}')` }}
                    aria-label={featuredNews.title}
                  />
                )}
              </div>
            </Reveal>
          )}

          {/* Noticias Section wrapper */}
          <section id="noticias" aria-label="Noticias deportivas" style={{ display: 'contents' }}>
            {/* Date Navigator */}
            <Reveal>
              <div className="date-navigator">
                <button className="date-nav-btn" onClick={handlePrevDay} title="Día anterior">
                  ◀
                </button>
                <div className="date-nav-label" style={{ cursor: filterDate ? 'default' : 'pointer' }} onClick={() => !filterDate && setFilterDate(new Date())}>
                  <span>
                    {filterDate ? formatSpanishDate(filterDate) : `Todas las fechas (Hoy: ${formatSpanishDate(new Date())})`}
                  </span>
                  {filterDate && (
                    <button className="date-nav-clear" onClick={(e) => { e.stopPropagation(); handleClearDateFilter(); }} title="Mostrar todas las fechas">
                      ✕ Ver todas
                    </button>
                  )}
                </div>
                <button className="date-nav-btn" onClick={handleNextDay} title="Día siguiente">
                  ▶
                </button>
              </div>
            </Reveal>

            {/* Category Nav */}
            <Reveal>
              <nav className="filter-container">
                {categories.map(cat => (
                  <button
                    key={cat}
                    className={`filter-tag ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </nav>
            </Reveal>

            {/* News Bento Grid */}
            <Reveal>
              <BentoGrid
                newsList={filteredNews}
                onCardClick={handleCardClick}
                onResetClick={() => { setSelectedCategory('Todos'); setSearchTerm(''); }}
                session={session}
                onCardResize={handleCardResize}
              />
            </Reveal>
          </section>

          {/* Quote Block */}
          <Reveal>
            <div className="quote-block">
              "El deporte es un collage de emociones recortadas con tijera y pegadas con pasión"
              <div style={{ fontSize: '0.78rem', marginTop: '0.6rem', color: 'var(--ink-muted)', fontStyle: 'normal', fontFamily: 'var(--font-sans)', letterSpacing: '0.08em' }}>
                — Redacción Acreditadas
              </div>
            </div>
          </Reveal>

          {/* ── TEAM SECTION ──────────────────────── */}
          <Reveal id="quienes-somos" style={{ marginTop: '3rem' }}>
            <div className="vintage-rule">
              <span>✦ Nuestro Equipo ✦</span>
            </div>
            <h2 className="section-heading">Quiénes Somos</h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
              {[
                { name: 'Yael Hermosid', bg: '#FFAEC1', text: '#4A071A', link: 'https://www.instagram.com/yael.hermosid?igsh=Y3I0NGhiZDFmemQz' },
                { name: 'Carolina Barreyro', bg: '#A7F3D0', text: '#064E3B', link: 'https://www.instagram.com/caroyanel?igsh=MWJhcDN0bDJhMWQ5Nw==' },
                { name: 'Diego Maldonado', bg: '#FDE68A', text: '#78350F', link: 'https://www.instagram.com/diegodaniel1000?igsh=NzVndXI0Z29kYW9s' },
                { name: 'Joaquin Yanten', bg: '#D8B4FE', text: '#3B0764', link: 'https://www.instagram.com/joaquinn.y?igsh=MWg4cDhobmN0ZjhtYw==' },
                { name: 'Joaquin Da Silva', bg: '#BAE6FD', text: '#0C4A6E', link: 'https://www.instagram.com/joaquindasilva23?igsh=cTMyZmh0d2RoN3lo' },
                { name: 'Thiago Molina', bg: '#FDBA74', text: '#7C2D12', link: '' },
                { name: 'Bautista Heredia', bg: '#BBF7D0', text: '#14532D', link: '' },
                { name: 'Dylan Camacho', bg: '#C7D2FE', text: '#312E81', link: '' },
                { name: 'Fabricio Almanza', bg: '#FECACA', text: '#7F1D1D', link: '' },
              ].map(m => (
                <div
                  key={m.name}
                  className="team-card"
                  style={{
                    backgroundColor: m.bg, color: m.text,
                    padding: '1.75rem', borderRadius: '3px',
                    textAlign: 'center',
                    border: '6px solid var(--paper)',
                    outline: '1px solid var(--cream-border)',
                    boxShadow: '6px 6px 0 rgba(0,0,0,0.07)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem',
                    justifyContent: 'center',
                  }}
                >
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>{m.name}</h3>
                  <a
                    href={m.link || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="team-ig-link"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: 'rgba(255,255,255,0.4)',
                      color: m.text,
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.6)'; e.currentTarget.style.transform = 'scale(1.1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.4)'; e.currentTarget.style.transform = 'none'; }}
                  >
                    <InstagramIcon size={18} />
                  </a>
                </div>
              ))}
            </div>
          </Reveal>

          {/* ── SOCIALS SECTION ───────────────────── */}
          <Reveal id="conectate" style={{ marginTop: '3.5rem', textAlign: 'center' }}>
            <div className="vintage-rule">
              <span>✦ Nuestras Redes ✦</span>
            </div>
            <h2 className="section-heading">Conectate</h2>
            <p style={{
              fontFamily: 'var(--font-serif)', fontStyle: 'italic',
              fontSize: '1.05rem', color: 'var(--ink-muted)',
              marginBottom: '2rem', maxWidth: '520px', margin: '0 auto 2rem',
            }}>
              Seguinos en nuestras redes para no perderte ninguna novedad del deporte.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <a href="https://www.instagram.com/acreditadasok" target="_blank" rel="noopener noreferrer"
                className="social-btn"
                style={{
                  background: 'linear-gradient(45deg, #f09433, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888)',
                  color: '#fff', boxShadow: '4px 4px 0 rgba(0,0,0,0.2)',
                  display: 'inline-flex', alignItems: 'center', gap: '0.55rem'
                }}>
                <InstagramIcon size={16} color="#fff" /> Instagram
              </a>
              <a href="https://www.tiktok.com/@acreditadasok?lang=es-419" target="_blank" rel="noopener noreferrer"
                className="social-btn"
                style={{
                  backgroundColor: 'var(--ink)', color: 'var(--paper)',
                  border: '1px solid var(--cream-border)',
                  boxShadow: '4px 4px 0 rgba(0,0,0,0.25)',
                  display: 'inline-flex', alignItems: 'center', gap: '0.55rem'
                }}>
                <TikTokIcon size={16} color="var(--paper)" /> TikTok
              </a>
            </div>
          </Reveal>

          {/* ── FOOTER ────────────────────────────── */}
          <div style={{
            marginTop: '3rem',
            borderTop: '1px solid var(--cream-border)',
            paddingTop: '1.75rem',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            fontSize: '0.78rem', color: 'var(--ink-muted)',
            fontFamily: 'var(--font-sans)', fontWeight: 500,
            letterSpacing: '0.04em',
          }}>
            <a 
              href="https://www.linkedin.com/in/bautista-hermosid-33a340350/" 
              target="_blank" 
              rel="noopener noreferrer"
              style={{
                color: 'var(--ink-muted)',
                textDecoration: 'none',
                transition: 'color 0.2s',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--ink)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--ink-muted)'}
            >
              Diseñado por Bautista Hermosid
            </a>
          </div>

        </div>
      </main>


      {/* ── MODALS ────────────────────────────── */}
      <Suspense fallback={null}>
        {isAuthOpen && (
          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
            onRedactorSuccess={(user) => {
              setSession(user);
              setIsAuthOpen(false);
              setIsCreatorOpen(true);
            }}
            onAdminSuccess={(user) => {
              setSession(user);
              setIsAuthOpen(false);
              setIsAdminOpen(true);
            }}
          />
        )}
        {isAdminOpen && (
          <AdminPanel
            isOpen={isAdminOpen}
            onClose={() => setIsAdminOpen(false)}
            session={session}
            onOpenCreator={() => { setIsAdminOpen(false); setIsCreatorOpen(true); }}
          />
        )}
        {isCreatorOpen && (
          <CardCreator
            isOpen={isCreatorOpen}
            onClose={() => setIsCreatorOpen(false)}
            onPublish={handlePublish}
            onUpdateNews={handleUpdateNews}
            newsList={newsList}
            onDeleteNews={handleDeleteNews}
            onReorderNews={handleReorderNews}
            onSetFeatured={handleSetFeatured}
            session={session}
          />
        )}
      </Suspense>
      <ArticleView
        news={selectedNews}
        onClose={() => setSelectedNews(null)}
      />

      {/* Decorative floating emojis (like the reference) */}
      <div style={{ position: 'fixed', bottom: 20, left: 20, opacity: 0.18, pointerEvents: 'none', zIndex: 1000, fontSize: 42 }}>
        ✂️📰
      </div>
      <div style={{ position: 'fixed', top: '20%', right: 12, fontSize: 26, opacity: 0.16, transform: 'rotate(15deg)', pointerEvents: 'none', zIndex: 1000 }}>
        ⚽🖍️
      </div>

    </div>
  );
}
