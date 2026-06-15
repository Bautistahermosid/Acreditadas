import React from 'react';
import { X, Eye, Calendar, User, Clock } from 'lucide-react';

export default function ArticleView({ news, isOpen, onClose }) {
  if (!news) return null;

  const { title, subtitle, category, author, content, date, bgColor, textColor, emoji, image, stickers = [], reads = 0 } = news;

  return (
    <div className={`modal-backdrop ${isOpen ? 'open' : ''}`} onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Cerrar artículo">
          <X size={20} />
        </button>

        {/* Modal Header Section matching the card's pastel theme */}
        <div style={{ padding: '2.5rem 2.5rem 1.5rem 2.5rem', backgroundColor: bgColor, color: textColor }}>
          {/* Top Row: Joined Emoji & Category tag + Stickers */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
            <span 
              className="badge" 
              style={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.45)', 
                color: textColor, 
                border: '1px solid rgba(0, 0, 0, 0.05)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.4rem 0.8rem',
                borderRadius: '9999px',
                fontSize: '0.8rem',
                fontWeight: '600'
              }}
            >
              <span style={{ fontSize: '1.25rem', lineHeight: '1' }}>{emoji}</span>
              <span>{category}</span>
            </span>

            <div style={{ display: 'flex', gap: '0.3rem' }}>
              {stickers.map((sticker, idx) => (
                <span
                  key={idx}
                  className="badge"
                  style={{
                    background: '#1C1B19',
                    color: '#FFFFFF',
                    border: '1.5px solid #FFFFFF',
                    fontSize: '0.65rem',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  {sticker}
                </span>
              ))}
            </div>
          </div>

          {/* Photo of the note (La foto debajo de los iconos/stickers) */}
          <div 
            style={{ 
              width: '100%', 
              height: '300px', 
              borderRadius: '20px', 
              overflow: 'hidden', 
              boxShadow: 'var(--shadow-md)', 
              marginBottom: '1.5rem',
              border: '1px solid rgba(0, 0, 0, 0.05)'
            }}
          >
            <img 
              src={image || 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=600&auto=format&fit=crop'} 
              alt={title} 
              style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
            />
          </div>

          {/* Title (Debajo de la foto) */}
          <h1 
            style={{ 
              fontSize: '2.1rem', 
              lineHeight: '1.2', 
              marginBottom: '0.75rem',
              fontFamily: 'var(--font-display)',
              fontWeight: '800'
            }}
          >
            {title}
          </h1>

          {/* Description (Debajo del título y visible solo al clickear) */}
          <p 
            style={{ 
              fontSize: '1.15rem', 
              lineHeight: '1.45', 
              fontWeight: '500', 
              opacity: 0.9, 
              marginBottom: '0.25rem',
              fontFamily: 'var(--font-body)',
              fontStyle: 'italic'
            }}
          >
            {subtitle}
          </p>
        </div>

        {/* Details & Full Body Content */}
        <div className="article-body-container" style={{ paddingTop: '1.5rem' }}>
          <div className="article-details">
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <User size={15} style={{ color: 'var(--color-primary)' }} />
                <span style={{ fontWeight: '600', color: 'var(--color-text)' }}>Por {author}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Calendar size={14} />
                <span>{date}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <Clock size={14} />
                <span>3 min de lectura</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Eye size={15} />
              <span>{reads + 1} lecturas</span>
            </div>
          </div>

          <div className="article-content" style={{ fontFamily: 'var(--font-body)' }}>
            {content.split('\n\n').map((paragraph, index) => (
              <p key={index} style={{ marginBottom: '1.25rem' }}>{paragraph}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
