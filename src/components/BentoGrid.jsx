import React from 'react';
import NewsCard from './NewsCard';
import { RotateCcw } from 'lucide-react';

export default function BentoGrid({ newsList, onCardClick, onResetClick }) {
  if (newsList.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-state-icon">🦖</span>
        <h3 className="empty-state-title">No encontramos noticias</h3>
        <p className="text-muted" style={{ color: 'var(--color-text-muted)', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
          No hay notas publicadas que coincidan con la búsqueda o el filtro seleccionado. ¡Prueba reiniciando los filtros o creando una nueva nota!
        </p>
        <button className="btn" onClick={onResetClick}>
          <RotateCcw size={16} />
          <span>Ver todas las noticias</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bento-grid">
      {newsList.map((news) => (
        <NewsCard key={news.id} news={news} onClick={onCardClick} />
      ))}
    </div>
  );
}
