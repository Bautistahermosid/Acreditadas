import React, { useState, useEffect, useRef } from 'react';
import { X, Check, Flame, Trophy, ImageIcon, Upload, Plus, Trash2, ArrowUp, ArrowDown, Pencil, Star } from 'lucide-react';
import { pastelColors, sportsEmojis, defaultStickers, presetImages } from '../data/initialData';
import confetti from 'canvas-confetti';

// ── Tab Button ─────────────────────────────────────────────────
function Tab({ label, icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: 1, padding: '0.6rem 1rem',
        fontFamily: 'var(--font-sans)', fontWeight: 600,
        fontSize: '0.78rem', letterSpacing: '0.08em', textTransform: 'uppercase',
        border: 'none', borderBottom: active ? '3px solid var(--amber-dark)' : '3px solid transparent',
        background: 'none', cursor: 'pointer',
        color: active ? 'var(--ink)' : 'var(--ink-muted)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem',
        transition: 'all 0.2s',
      }}
    >
      {icon} {label}
    </button>
  );
}

export default function CardCreator({ isOpen, onClose, onPublish, onUpdateNews, newsList, onDeleteNews, onReorderNews, onSetFeatured, session }) {
  const [tab, setTab] = useState('nueva');
  const [editingNote,    setEditingNote]   = useState(null);

  // ── Nueva Nota state ──────────────────────────────────────────
  const [title,          setTitle]         = useState('');
  const [subtitle,       setSubtitle]      = useState('');
  const [category,       setCategory]      = useState('Fútbol');
  const [content,        setContent]       = useState('');
  const [colorIndex,     setColorIndex]    = useState(0);
  const [selectedEmoji,  setSelectedEmoji] = useState('⚽');
  const [activeStickers, setActiveStickers]= useState([]);
  const [gridSpan,       setGridSpan]      = useState('normal');
  const [imageUrl,       setImageUrl]      = useState(presetImages[0].url);
  const [imageMode,      setImageMode]     = useState('preset'); // 'preset' | 'url' | 'file'

  // Custom sticker input
  const [customStickerInput, setCustomStickerInput] = useState('');
  const [allStickers,        setAllStickers]        = useState(defaultStickers);

  // File upload
  const fileInputRef = useRef(null);

  // Reset on open
  useEffect(() => {
    if (isOpen) {
      setTab('nueva');
      setEditingNote(null);
      setTitle(''); setSubtitle(''); setCategory('Fútbol');
      setContent('');
      setColorIndex(0); setSelectedEmoji('⚽');
      setActiveStickers([]); setGridSpan('normal');
      setImageUrl(presetImages[0].url); setImageMode('preset');
      setCustomStickerInput('');
    }
  }, [isOpen]);

  // Auto-match preset image to category
  useEffect(() => {
    if (imageMode !== 'preset') return;
    const match = presetImages.find(img => img.name.toLowerCase().includes(category.toLowerCase()))
      || (category === 'Fórmula 1' ? presetImages[1]
        : category === 'Básquet' ? presetImages[2]
        : category === 'Polideportivo' ? presetImages[5] : null);
    if (match) setImageUrl(match.url);
  }, [category, imageMode]);

  // ── File upload handler ──────────────────────────────────────
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImageUrl(ev.target.result); // base64
      setImageMode('file');
    };
    reader.readAsDataURL(file);
  };

  // ── Sticker logic ────────────────────────────────────────────
  const handleStickerToggle = (sticker) => {
    setActiveStickers(prev =>
      prev.includes(sticker)
        ? prev.filter(s => s !== sticker)
        : prev.length < 3 ? [...prev, sticker] : prev
    );
  };

  const handleAddCustomSticker = () => {
    const val = customStickerInput.trim().toUpperCase();
    if (!val || allStickers.includes(val)) return;
    setAllStickers(prev => [...prev, val]);
    // Auto-select if under limit
    if (activeStickers.length < 3) setActiveStickers(prev => [...prev, val]);
    setCustomStickerInput('');
  };

  const handleStartEdit = (note) => {
    setEditingNote(note);
    setTitle(note.title);
    setSubtitle(note.subtitle || '');
    setCategory(note.category);
    setContent(note.content);
    const colorIdx = pastelColors.findIndex(c => c.bg === note.bgColor);
    setColorIndex(colorIdx !== -1 ? colorIdx : 0);
    setSelectedEmoji(note.emoji || '⚽');
    setActiveStickers(note.stickers || []);
    setGridSpan(note.gridSpan || 'normal');
    setImageUrl(note.image || '');
    setImageMode(note.image ? 'url' : 'preset');
    setTab('nueva');
  };

  const handleCancelEdit = () => {
    setEditingNote(null);
    setTitle(''); setSubtitle(''); setCategory('Fútbol');
    setContent('');
    setColorIndex(0); setSelectedEmoji('⚽');
    setActiveStickers([]); setGridSpan('normal');
    setImageUrl(presetImages[0].url); setImageMode('preset');
  };

  // ── Submit note ──────────────────────────────────────────
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert('Por favor completá el título y el contenido.');
      return;
    }
    const color = pastelColors[colorIndex];
    if (editingNote) {
      onUpdateNews({
        ...editingNote,
        title: title.trim(),
        subtitle: subtitle.trim() || 'Nota deportiva publicada recientemente.',
        category,
        content: content.trim(),
        bgColor: color.bg,
        textColor: color.text,
        emoji: selectedEmoji,
        image: imageUrl || presetImages[5].url,
        stickers: activeStickers,
        gridSpan,
      });
      setEditingNote(null);
    } else {
      onPublish({
        id: `news-${Date.now()}`,
        title: title.trim(),
        subtitle: subtitle.trim() || 'Nota deportiva publicada recientemente.',
        category, author: session?.name || 'Redactor', content: content.trim(),
        bgColor: color.bg, textColor: color.text,
        emoji: selectedEmoji,
        image: imageUrl || presetImages[5].url,
        stickers: activeStickers,
        gridSpan,
        date: new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }),
        reads: 0,
      });
    }
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ['#e9e2d4','#b87c4f','#1e1b17','#fef8ef','#cb7b3c'] });
    onClose();
  };

  const selectedColor = pastelColors[colorIndex];

  // ── Shared input style ────────────────────────────────────────
  const inp = { fontFamily: 'var(--font-sans)', fontSize: '0.88rem', padding: '0.55rem 0.85rem', borderRadius: '3px', border: '1.5px solid var(--cream-border)', background: 'var(--paper)', color: 'var(--ink)', outline: 'none', width: '100%' };

  return (
    <div className={`drawer-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose}>
      <div className="drawer-content" onClick={e => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className="drawer-header">
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Flame size={18} color="var(--amber-dark)" /> Área de Redacción
          </h2>
          <button className="modal-close-btn" onClick={onClose} style={{ position: 'static' }}>
            <X size={18} />
          </button>
        </div>

        {/* ── Tabs ── */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--cream-border)', background: 'var(--kraft-light)' }}>
          <Tab label={editingNote ? "Editar Nota" : "Nueva Nota"} icon={<Pencil size={13}/>} active={tab === 'nueva'} onClick={() => setTab('nueva')} />
          <Tab label="Gestionar Notas" icon={<Trophy size={13}/>} active={tab === 'gestionar'} onClick={() => setTab('gestionar')} />
        </div>

        {/* ════════════════════════════════════════
            TAB 1 — NUEVA NOTA
        ════════════════════════════════════════ */}
        {tab === 'nueva' && (
          <>
            <div className="drawer-body">

              {/* Live preview */}
              <div className="preview-container">
                <div className="preview-title">Vista Previa</div>
                <div className="news-card" style={{ backgroundColor: selectedColor.bg, color: selectedColor.text, cursor: 'default', minHeight: '200px', display: 'flex', flexDirection: 'column' }}>
                  <div className="card-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.45)', color: selectedColor.text, border: '1px solid rgba(0,0,0,0.06)', borderRadius: '12px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <span style={{ fontSize: '1rem' }}>{selectedEmoji}</span> {category}
                    </span>
                    <div style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {activeStickers.map((s, i) => (
                        <span key={i} style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, fontSize: '0.58rem', padding: '0.2rem 0.55rem', background: 'var(--ink)', color: 'var(--paper)', borderRadius: '2px', letterSpacing: '0.06em', textTransform: 'uppercase', transform: `rotate(${(i%2===0?1:-1)*(3+i*2)}deg)` }}>{s}</span>
                      ))}
                    </div>
                  </div>
                  <div style={{ width: '100%', height: '100px', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.06)', borderRadius: '2px', marginBottom: '0.6rem' }}>
                    <img src={imageUrl || presetImages[0].url} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', fontWeight: 700, borderLeft: '4px solid var(--rust)', paddingLeft: '8px', lineHeight: 1.2 }}>
                    {title || 'Escribe un título...'}
                  </h3>
                  <div className="card-footer" style={{ borderTop: '1px dashed rgba(0,0,0,0.1)', marginTop: 'auto', paddingTop: '0.4rem', fontSize: '0.68rem', display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-sans)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    <span>{session?.name || 'Autor'}</span>
                    <span>Ahora</span>
                  </div>
                </div>
              </div>

              <form id="nueva-nota-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>

                {/* Título */}
                <div className="form-group">
                  <label>Título *</label>
                  <input className="form-control" type="text" placeholder="Ej: Colapinto brilla en Williams..." value={title} onChange={e => setTitle(e.target.value)} maxLength={80} required />
                </div>

                {/* Subtítulo */}
                <div className="form-group">
                  <label>Subtítulo / Bajada (visible solo al abrir)</label>
                  <input className="form-control" type="text" placeholder="Ej: El piloto remontó 8 puestos y rozó el podio..." value={subtitle} onChange={e => setSubtitle(e.target.value)} maxLength={140} />
                </div>

                {/* Categoría */}
                <div className="form-group">
                  <label>Categoría</label>
                  <select className="form-control" value={category} onChange={e => setCategory(e.target.value)}>
                    <option value="Fútbol">⚽ Fútbol</option>
                    <option value="Básquet">🏀 Básquet</option>
                    <option value="Tenis">🎾 Tenis</option>
                    <option value="Fórmula 1">🏎️ Fórmula 1</option>
                    <option value="Rugby">🏉 Rugby</option>
                    <option value="Hockey">🏑 Hockey</option>
                    <option value="Futsal">🥅 Futsal</option>
                    <option value="Polideportivo">🏆 Polideportivo</option>
                  </select>
                </div>

                {/* ── Foto ── */}
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><ImageIcon size={14}/> Foto de Portada</label>

                  {/* Mode switcher */}
                  <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.65rem' }}>
                    {[['preset','Prediseñadas'],['file','Subir Foto'],['url','URL']].map(([mode, label]) => (
                      <button key={mode} type="button" onClick={() => setImageMode(mode)}
                        style={{
                          fontFamily: 'var(--font-sans)', fontSize: '0.7rem', fontWeight: 600,
                          letterSpacing: '0.06em', textTransform: 'uppercase',
                          padding: '0.3rem 0.7rem', borderRadius: '12px', cursor: 'pointer',
                          border: '1.5px solid var(--cream-border)',
                          background: imageMode === mode ? 'var(--ink)' : 'var(--paper)',
                          color:      imageMode === mode ? 'var(--paper)' : 'var(--ink-muted)',
                          transition: 'all 0.2s',
                        }}>
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Preset grid */}
                  {imageMode === 'preset' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                      {presetImages.map((img, idx) => (
                        <div key={idx} onClick={() => setImageUrl(img.url)} style={{ height: '60px', borderRadius: '3px', overflow: 'hidden', cursor: 'pointer', border: imageUrl === img.url ? '3px solid var(--amber-dark)' : '2px solid var(--cream-border)', position: 'relative', transition: 'all 0.15s' }}>
                          <img src={img.url} alt={img.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: '0.5rem', padding: '2px 4px', textAlign: 'center', letterSpacing: '0.04em' }}>{img.name.split(' ')[0]}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* File upload */}
                  {imageMode === 'file' && (
                    <div>
                      <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileUpload} />
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          border: '2px dashed var(--cream-border)', borderRadius: '4px',
                          padding: '1.5rem 1rem', textAlign: 'center', cursor: 'pointer',
                          background: 'var(--kraft-light)', transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--amber)'}
                        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--cream-border)'}
                      >
                        <Upload size={24} style={{ margin: '0 auto 0.5rem', display: 'block', color: 'var(--ink-muted)' }} />
                        <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: 'var(--ink-muted)', lineHeight: 1.4 }}>
                          Click para elegir una foto<br/><span style={{ fontSize: '0.7rem', opacity: 0.7 }}>JPG, PNG, WEBP — se guarda localmente</span>
                        </p>
                      </div>
                      {imageUrl && imageUrl.startsWith('data:') && (
                        <div style={{ marginTop: '0.5rem', borderRadius: '3px', overflow: 'hidden', border: '2px solid var(--amber)', height: '80px' }}>
                          <img src={imageUrl} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* URL input */}
                  {imageMode === 'url' && (
                    <input className="form-control" type="url" placeholder="https://ejemplo.com/foto.jpg" value={imageUrl.startsWith('data:') ? '' : imageUrl} onChange={e => setImageUrl(e.target.value)} />
                  )}
                </div>

                {/* Color */}
                <div className="form-group">
                  <label>Color de fondo</label>
                  <div className="picker-grid">
                    {pastelColors.map((c, idx) => (
                      <div key={idx} className={`color-option ${colorIndex === idx ? 'active' : ''}`} style={{ backgroundColor: c.bg, color: c.text }} onClick={() => setColorIndex(idx)}>
                        {colorIndex === idx && <Check size={16}/>}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Emoji */}
                <div className="form-group">
                  <label>Icono principal</label>
                  <div className="picker-grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
                    {sportsEmojis.map((eo, idx) => (
                      <div key={idx} className={`emoji-option ${selectedEmoji === eo.emoji ? 'active' : ''}`} onClick={() => setSelectedEmoji(eo.emoji)}>
                        {eo.emoji}
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── Stickers ── */}
                <div className="form-group">
                  <label>Stickers (máx. 3 activos)</label>

                  {/* Custom sticker creator */}
                  <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.65rem' }}>
                    <input
                      style={{ ...inp, flex: 1, textTransform: 'uppercase', letterSpacing: '0.06em' }}
                      type="text" maxLength={14}
                      placeholder="Crear sticker propio..."
                      value={customStickerInput}
                      onChange={e => setCustomStickerInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomSticker(); } }}
                    />
                    <button type="button" className="btn" onClick={handleAddCustomSticker}
                      style={{ padding: '0.5rem 0.7rem', flexShrink: 0 }}
                      disabled={!customStickerInput.trim()}>
                      <Plus size={14}/>
                    </button>
                  </div>

                  <div className="sticker-chips">
                    {allStickers.map((sticker, idx) => {
                      const isActive = activeStickers.includes(sticker);
                      const isCustom = !defaultStickers.includes(sticker);
                      return (
                        <div key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.1rem' }}>
                          <button type="button"
                            className={`sticker-chip ${isActive ? 'active' : ''}`}
                            onClick={() => handleStickerToggle(sticker)}
                            disabled={!isActive && activeStickers.length >= 3}
                            style={{ opacity: (!isActive && activeStickers.length >= 3) ? 0.4 : 1 }}
                          >
                            {sticker}
                          </button>
                          {isCustom && (
                            <button type="button"
                              onClick={() => {
                                setAllStickers(p => p.filter(s => s !== sticker));
                                setActiveStickers(p => p.filter(s => s !== sticker));
                              }}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)', padding: '1px', lineHeight: 1 }}
                              title="Eliminar sticker"
                            >
                              <X size={10}/>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tamaño */}
                <div className="form-group">
                  <label>Tamaño en el mosaico</label>
                  <select className="form-control" value={gridSpan} onChange={e => setGridSpan(e.target.value)}>
                    <option value="normal">Normal (1×1)</option>
                    <option value="wide">Principal — Grande (2×2)</option>
                    <option value="tall">Destacado Vertical (1×2)</option>
                    <option value="2x1">Ancho (2×1)</option>
                  </select>
                  <p style={{ fontSize: '0.72rem', color: 'var(--ink-muted)', marginTop: '0.45rem', lineHeight: 1.4, fontFamily: 'var(--font-sans)' }}>
                    💡 <em>Tip: Podés redimensionar tus notas libremente arrastrando la esquina inferior derecha directamente en la grilla principal.</em>
                  </p>
                </div>


                {/* Contenido */}
                <div className="form-group">
                  <label>Contenido completo *</label>
                  <textarea className="form-control" placeholder="Escribí la noticia con todos los detalles..." value={content} onChange={e => setContent(e.target.value)} rows={6} style={{ resize: 'vertical' }} required />
                </div>

              </form>
            </div>

            <div className="drawer-footer">
              {editingNote && (
                <button className="btn" type="button" onClick={handleCancelEdit} style={{ marginRight: 'auto', background: '#e9e2d4' }}>
                  Cancelar Edición
                </button>
              )}
              <button className="btn" type="button" onClick={onClose}>Cancelar</button>
              <button className="btn btn-primary" type="button" onClick={handleSubmit}>
                <Trophy size={15}/> {editingNote ? "Guardar Cambios" : "Publicar Nota"}
              </button>
            </div>
          </>
        )}

        {/* ════════════════════════════════════════
            TAB 2 — GESTIONAR NOTAS
        ════════════════════════════════════════ */}
        {tab === 'gestionar' && (
          <div className="drawer-body">
            {(!newsList || newsList.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--ink-muted)', fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontSize: '1.1rem' }}>
                No hay notas publicadas todavía.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <p style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--ink-muted)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                  {newsList.length} nota{newsList.length !== 1 ? 's' : ''} publicada{newsList.length !== 1 ? 's' : ''}
                </p>

                {newsList.map((news, idx) => (
                  <div key={news.id} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    background: 'var(--paper)', border: '1px solid var(--cream-border)',
                    borderLeft: '5px solid var(--amber)',
                    borderRadius: '3px', padding: '0.75rem 0.85rem',
                    boxShadow: '3px 3px 0 rgba(0,0,0,0.04)',
                  }}>
                    {/* Thumbnail */}
                    {news.image && (
                      <div style={{ width: '52px', height: '52px', flexShrink: 0, overflow: 'hidden', borderRadius: '2px', border: '1px solid var(--cream-border)' }}>
                        <img src={news.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'sepia(10%)' }} />
                      </div>
                    )}

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: '0.92rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '0.2rem' }}>
                        {news.emoji} {news.title}
                      </div>
                      <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.65rem', color: 'var(--ink-muted)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                        {news.category} · {news.author} · {news.date}
                      </div>
                    </div>

                    {/* Actions: reorder */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flexShrink: 0 }}>
                      <button
                        type="button" title="Mover arriba" disabled={idx === 0}
                        onClick={() => onReorderNews(idx, idx - 1)}
                        style={{ width: '28px', height: '28px', borderRadius: '2px', border: '1.5px solid var(--cream-border)', background: idx === 0 ? 'var(--kraft)' : 'var(--paper)', display: 'grid', placeItems: 'center', cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.35 : 1, transition: 'all 0.15s' }}>
                        <ArrowUp size={13}/>
                      </button>
                      <button
                        type="button" title="Mover abajo" disabled={idx === newsList.length - 1}
                        onClick={() => onReorderNews(idx, idx + 1)}
                        style={{ width: '28px', height: '28px', borderRadius: '2px', border: '1.5px solid var(--cream-border)', background: idx === newsList.length - 1 ? 'var(--kraft)' : 'var(--paper)', display: 'grid', placeItems: 'center', cursor: idx === newsList.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === newsList.length - 1 ? 0.35 : 1, transition: 'all 0.15s' }}>
                        <ArrowDown size={13}/>
                      </button>
                    </div>

                    {/* Edit */}
                    <button
                      type="button"
                      title="Editar nota"
                      onClick={() => handleStartEdit(news)}
                      style={{
                        width: '32px', height: '32px', borderRadius: '3px', flexShrink: 0,
                        background: 'var(--kraft-light)', border: '1.5px solid var(--cream-border)',
                        display: 'grid', placeItems: 'center', cursor: 'pointer',
                        transition: 'all 0.2s',
                        color: 'var(--ink)'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'var(--amber-dark)'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'var(--kraft-light)'; e.currentTarget.style.color = 'var(--ink)'; }}
                    >
                      <Pencil size={14} />
                    </button>

                    {/* Star: set as featured portada */}
                    <button
                      type="button"
                      title={news.isFeatured ? 'Portada actual' : 'Poner como Portada'}
                      onClick={() => onSetFeatured(news.id)}
                      style={{
                        width: '32px', height: '32px', borderRadius: '3px', flexShrink: 0,
                        background: news.isFeatured ? '#FEF08A' : 'var(--paper)',
                        border: `1.5px solid ${news.isFeatured ? '#CA8A04' : 'var(--cream-border)'}`,
                        display: 'grid', placeItems: 'center', cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      <Star size={14} color={news.isFeatured ? '#92400E' : 'var(--ink-muted)'} fill={news.isFeatured ? '#FDE68A' : 'none'}/>
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      title="Eliminar nota"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar "${news.title}"?`)) onDeleteNews(news.id);
                      }}
                      style={{
                        width: '32px', height: '32px', borderRadius: '3px', flexShrink: 0,
                        background: '#FEE2E2', border: '1.5px solid #FECACA',
                        display: 'grid', placeItems: 'center', cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#DC2626'; e.currentTarget.style.borderColor = '#DC2626'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = '#FEE2E2'; e.currentTarget.style.borderColor = '#FECACA'; }}
                    >
                      <Trash2 size={14} color="#991B1B" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
