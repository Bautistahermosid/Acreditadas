import React, { useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';

function parseGridSpan(gridSpan) {
  if (!gridSpan) return { cols: 1, rows: 1 };
  if (gridSpan === 'wide') return { cols: 2, rows: 2 };
  if (gridSpan === 'tall') return { cols: 1, rows: 2 };
  if (gridSpan === 'normal') return { cols: 1, rows: 1 };
  
  const match = gridSpan.match(/^(\d+)x(\d+)$/);
  if (match) {
    return { cols: parseInt(match[1], 10), rows: parseInt(match[2], 10) };
  }
  return { cols: 1, rows: 1 };
}

export default function NewsCard({ news, onClick, session, onResizeStart }) {
  const {
    id, title, category, author, date, bgColor, textColor,
    emoji, image, stickers = [], gridSpan, reads = 0,
  } = news;

  const { cols, rows } = parseGridSpan(gridSpan);
  const spanClass = gridSpan === 'wide' ? 'grid-span-wide' : gridSpan === 'tall' ? 'grid-span-tall' : '';
  const imageHeight = rows === 1 ? '105px' : rows === 2 ? '250px' : rows === 3 ? '440px' : '620px';

  // Random slight rotation — the collage artisanal feel
  const cardRef = useRef(null);
  useEffect(() => {
    if (cardRef.current) {
      const r = (Math.random() * 1.6 - 0.8).toFixed(2);
      cardRef.current.style.transform = `rotate(${r}deg)`;
    }
  }, []);

  const getInitials = name =>
    name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  return (
    <article
      ref={cardRef}
      className={`news-card ${spanClass}`}
      data-id={id}
      style={{
        backgroundColor: bgColor || 'var(--paper)',
        color: textColor || 'var(--ink)',
        display: 'flex',
        flexDirection: 'column',
        '--grid-cols': cols,
        '--grid-rows': rows,
      }}
      onClick={() => onClick(news)}
    >
      {/* ── Top row: emoji/category + stickers ── */}
      <div className="card-top">
        <span
          className="badge"
          style={{
            backgroundColor: 'rgba(255,255,255,0.45)',
            color: textColor || 'var(--ink)',
            border: '1px solid rgba(0,0,0,0.07)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            borderRadius: '12px',
            fontSize: '0.72rem',
          }}
        >
          <span style={{ fontSize: '1.05rem', lineHeight: 1 }}>{emoji}</span>
          <span>{category}</span>
        </span>

        {/* Stickers — stamp-style */}
        <div style={{ display: 'flex', gap: '0.2rem', zIndex: 3, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {stickers.map((sticker, idx) => {
            const rot = (idx % 2 === 0 ? 1 : -1) * (3 + idx * 2);
            return (
              <span
                key={idx}
                className="sticker"
                style={{
                  position: 'relative',
                  transform: `rotate(${rot}deg)`,
                  fontSize: '0.6rem',
                }}
              >
                {sticker}
              </span>
            );
          })}
        </div>
      </div>

      {/* ── Image ── */}
      <div
        className="card-image-container"
        style={{ width: '100%', height: imageHeight, borderRadius: '2px', margin: '0.6rem 0' }}
      >
        <img
          src={image || 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=600&auto=format&fit=crop'}
          alt={title}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>

      {/* ── Title (left-bar accent like the reference) ── */}
      <div className="card-body" style={{ flexGrow: 1 }}>
        <h3
          className="card-title"
          style={{
            color: 'inherit',
            fontSize: cols >= 2 ? '1.55rem' : '1.22rem',
          }}
        >
          {title}
        </h3>
      </div>

      {/* ── Footer ── */}
      <div className="card-footer" style={{ borderColor: 'rgba(0,0,0,0.09)', marginTop: '0.5rem' }}>
        <div className="card-author-group">
          <div className="card-avatar"
            style={{ backgroundColor: 'rgba(255,255,255,0.5)', color: textColor || 'var(--ink)' }}>
            {getInitials(author)}
          </div>
          <span>{author}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', opacity: 0.75 }}>
          <span>{date}</span>
        </div>
      </div>

      {session && onResizeStart && (
        <div
          className="card-resize-handle"
          onMouseDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onResizeStart(e, id);
          }}
          onTouchStart={(e) => {
            e.stopPropagation();
            onResizeStart(e, id);
          }}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="6" y1="21" x2="21" y2="6" />
            <line x1="12" y1="21" x2="21" y2="12" />
          </svg>
        </div>
      )}
    </article>
  );
}

