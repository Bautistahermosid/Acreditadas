import React from 'react';
import NewsCard from './NewsCard';
import { RotateCcw } from 'lucide-react';

export default function BentoGrid({ newsList, onCardClick, onResetClick, session, onCardResize }) {
  const handleResizeStart = (e, cardId) => {
    const cardEl = document.querySelector(`.news-card[data-id="${cardId}"]`);
    if (!cardEl) return;

    const gridEl = cardEl.parentElement;
    if (!gridEl) return;

    cardEl.classList.add('resizing');

    const gridRect = gridEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();

    const gap = parseFloat(window.getComputedStyle(gridEl).gap) || 24;
    const colWidth = (gridRect.width - gap * 2) / 3;
    const rowHeight = 230; // Matches grid-auto-rows: 230px in CSS

    const startX = e.clientX || (e.touches && e.touches[0].clientX);
    const startY = e.clientY || (e.touches && e.touches[0].clientY);
    const startWidth = cardRect.width;
    const startHeight = cardRect.height;

    let currentCols = parseInt(cardEl.style.getPropertyValue('--grid-cols') || '1', 10);
    let currentRows = parseInt(cardEl.style.getPropertyValue('--grid-rows') || '1', 10);

    const handleMouseMove = (moveEvent) => {
      const clientX = moveEvent.clientX || (moveEvent.touches && moveEvent.touches[0].clientX);
      const clientY = moveEvent.clientY || (moveEvent.touches && moveEvent.touches[0].clientY);
      if (clientX === undefined || clientY === undefined) return;

      const deltaX = clientX - startX;
      const deltaY = clientY - startY;

      const newWidth = startWidth + deltaX;
      const newHeight = startHeight + deltaY;

      let cols = Math.round((newWidth + gap) / (colWidth + gap));
      let rows = Math.round((newHeight + gap) / (rowHeight + gap));

      cols = Math.max(1, Math.min(3, cols));
      rows = Math.max(1, Math.min(4, rows));

      if (cols !== currentCols) {
        currentCols = cols;
        cardEl.style.setProperty('--grid-cols', cols);
        const titleEl = cardEl.querySelector('.card-title');
        if (titleEl) {
          titleEl.style.fontSize = cols >= 2 ? '1.55rem' : '1.22rem';
        }
      }
      if (rows !== currentRows) {
        currentRows = rows;
        cardEl.style.setProperty('--grid-rows', rows);
        const imgContainer = cardEl.querySelector('.card-image-container');
        if (imgContainer) {
          const newImgHeight = rows === 1 ? '105px' : rows === 2 ? '250px' : rows === 3 ? '440px' : '620px';
          imgContainer.style.height = newImgHeight;
        }
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);

      cardEl.classList.remove('resizing');

      if (onCardResize) {
        onCardResize(cardId, `${currentCols}x${currentRows}`);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleMouseMove, { passive: false });
    window.addEventListener('touchend', handleMouseUp);
  };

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
        <NewsCard 
          key={news.id} 
          news={news} 
          onClick={onCardClick} 
          session={session} 
          onResizeStart={handleResizeStart} 
        />
      ))}
    </div>
  );
}

