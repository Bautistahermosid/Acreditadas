import React, { useState } from 'react';
import { X, Plus, Search, ArrowUp, ArrowDown, Pencil, Star, Trash2, FileText } from 'lucide-react';
import { toPlainText, countWords, readingMinutes } from '../../utils/richContent';
import { CATEGORIES, readDraft } from './noteData';

export default function NotesList({ newsList = [], onNew, onEdit, onDelete, onReorder, onSetFeatured, onClose }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todas');
  const newDraft = readDraft(null);

  const q = query.trim().toLowerCase();
  const visible = newsList.filter(n =>
    (category === 'Todas' || n.category === category) &&
    (!q || `${n.title} ${n.author} ${n.subtitle}`.toLowerCase().includes(q))
  );
  const filtered = visible.length !== newsList.length;

  return (
    <div className="ne-list">
      <header className="ne-topbar">
        <h2 className="ne-list-title">Área de Redacción</h2>
        <div className="ne-topbar-actions">
          <button type="button" className="btn btn-primary" onClick={onNew}><Plus size={15} /> Nueva nota</button>
          <button type="button" className="ne-tool" onClick={onClose} aria-label="Cerrar redacción" title="Cerrar"><X size={18} /></button>
        </div>
      </header>

      <div className="ne-list-body">
        {newDraft && (
          <button type="button" className="ne-draft-card" onClick={onNew}>
            <FileText size={18} />
            <span>
              <strong>{newDraft.title || 'Borrador sin título'}</strong>
              <small>Borrador sin publicar · guardado el {new Date(newDraft.savedAt).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small>
            </span>
            <em>Continuar →</em>
          </button>
        )}

        <div className="ne-list-filters">
          <label className="ne-search">
            <Search size={15} />
            <input type="search" placeholder="Buscar por título o autor…" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
          <select className="form-control" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="Todas">Todas las categorías</option>
            {CATEGORIES.map(([c, e]) => <option key={c} value={c}>{e} {c}</option>)}
          </select>
        </div>

        <p className="ne-list-count">
          {visible.length} nota{visible.length !== 1 ? 's' : ''}{filtered ? ` de ${newsList.length}` : ''}
          {filtered && ' · el orden se cambia sin filtros'}
        </p>

        {visible.length === 0 ? (
          <div className="ne-list-empty">
            {newsList.length === 0 ? 'No hay notas publicadas todavía.' : 'Ninguna nota coincide con la búsqueda.'}
          </div>
        ) : (
          <ul className="ne-rows">
            {visible.map(news => {
              const idx = newsList.indexOf(news);
              const hasDraft = !!readDraft(news.id);
              const minutes = readingMinutes(countWords(toPlainText(news.content || '')));
              return (
                <li key={news.id} className="ne-row">
                  <button type="button" className="ne-row-main" onClick={() => onEdit(news)}>
                    <span className="ne-row-thumb" style={{ backgroundColor: news.bgColor }}>
                      {news.image ? <img src={news.image} alt="" /> : news.emoji}
                    </span>
                    <span className="ne-row-info">
                      <strong>{news.title}</strong>
                      <small>
                        {news.emoji} {news.category} · {news.author} · {news.date} · {minutes} min · {news.reads || 0} lecturas
                      </small>
                    </span>
                    <span className="ne-row-badges">
                      {news.isFeatured && <span className="ne-badge is-featured">Portada</span>}
                      {hasDraft && <span className="ne-badge">Cambios sin publicar</span>}
                    </span>
                  </button>
                  <div className="ne-row-actions">
                    {!filtered && (
                      <>
                        <button type="button" className="ne-tool" title="Mover arriba" disabled={idx === 0} onClick={() => onReorder(idx, idx - 1)}><ArrowUp size={15} /></button>
                        <button type="button" className="ne-tool" title="Mover abajo" disabled={idx === newsList.length - 1} onClick={() => onReorder(idx, idx + 1)}><ArrowDown size={15} /></button>
                      </>
                    )}
                    <button type="button" className="ne-tool" title="Editar nota" onClick={() => onEdit(news)}><Pencil size={15} /></button>
                    <button type="button" className={`ne-tool ${news.isFeatured ? 'is-featured' : ''}`} title={news.isFeatured ? 'Portada actual' : 'Poner como portada'} onClick={() => onSetFeatured(news.id)}>
                      <Star size={15} fill={news.isFeatured ? 'currentColor' : 'none'} />
                    </button>
                    <button type="button" className="ne-tool is-danger" title="Eliminar nota" onClick={() => { if (window.confirm(`¿Eliminar "${news.title}"?`)) onDelete(news.id); }}><Trash2 size={15} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
