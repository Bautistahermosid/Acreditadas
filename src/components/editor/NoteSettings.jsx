import React, { useState, useRef } from 'react';
import { ChevronDown, Check, Upload, Plus, X, Trash2, CircleCheck, CircleAlert, Rocket } from 'lucide-react';
import { pastelColors, sportsEmojis, defaultStickers } from '../../data/initialData';
import { compressImage } from '../../utils/richContent';
import { CATEGORIES } from './noteData';

function Section({ title, defaultOpen = true, children, id }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`ne-panel-section ${open ? 'is-open' : ''}`} id={id}>
      <button type="button" className="ne-panel-heading" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span>{title}</span>
        <ChevronDown size={16} />
      </button>
      {open && <div className="ne-panel-body">{children}</div>}
    </section>
  );
}

// Same look as the card in the home grid
export function CardPreview({ title, meta, author }) {
  const color = pastelColors[meta.colorIndex] || pastelColors[0];
  return (
    <div className="news-card ne-card-preview" style={{ backgroundColor: color.bg, color: color.text }}>
      <div className="card-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.45)', color: color.text, border: '1px solid rgba(0,0,0,0.06)', borderRadius: '12px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
          <span style={{ fontSize: '1rem' }}>{meta.emoji}</span> {meta.category}
        </span>
        <div style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {meta.stickers.map((s, i) => (
            <span key={s} className="ne-mini-sticker" style={{ transform: `rotate(${(i % 2 === 0 ? 1 : -1) * (3 + i * 2)}deg)` }}>{s}</span>
          ))}
        </div>
      </div>
      {meta.image && (
        <div className="ne-card-preview-img">
          <img src={meta.image} alt="" />
        </div>
      )}
      <h3 className="ne-card-preview-title">{title || 'Escribí un título…'}</h3>
      <div className="ne-card-preview-footer">
        <span>{author}</span>
        <span>Ahora</span>
      </div>
    </div>
  );
}

export function CoverPicker({ meta, setMeta }) {
  const [mode, setMode] = useState(meta.image && !meta.image.startsWith('data:') ? 'url' : 'file');
  const fileRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setMeta({ image: await compressImage(file) });
  };

  return (
    <div className="ne-cover-picker">
      <div className="ne-segmented">
        {[['file', 'Subir'], ['url', 'URL']].map(([m, label]) => (
          <button key={m} type="button" className={mode === m ? 'is-active' : ''} onClick={() => setMode(m)}>{label}</button>
        ))}
      </div>

      {mode === 'file' && (
        <>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
          <button type="button" className="ne-dropzone" onClick={() => fileRef.current?.click()}>
            <Upload size={22} />
            <span>Elegí una foto</span>
            <small>JPG, PNG o WEBP · se optimiza automáticamente</small>
          </button>
        </>
      )}

      {mode === 'url' && (
        <input className="form-control" type="url" placeholder="https://ejemplo.com/foto.jpg"
          value={meta.image?.startsWith('data:') ? '' : meta.image}
          onChange={e => setMeta({ image: e.target.value })} />
      )}
    </div>
  );
}

export default function NoteSettings({ title, subtitle, meta, setMeta, author, stats, isEditing }) {
  const [customSticker, setCustomSticker] = useState('');
  const allStickers = [...new Set([...defaultStickers, ...meta.stickers])];

  const toggleSticker = (s) => setMeta({
    stickers: meta.stickers.includes(s) ? meta.stickers.filter(x => x !== s) : meta.stickers.length < 3 ? [...meta.stickers, s] : meta.stickers,
  });

  const addCustomSticker = () => {
    const val = customSticker.trim().toUpperCase();
    if (!val) return;
    if (!meta.stickers.includes(val) && meta.stickers.length < 3) setMeta({ stickers: [...meta.stickers, val] });
    setCustomSticker('');
  };

  return (
    <div className="ne-settings">
      <Section title="Resumen">
        <dl className="ne-summary">
          <div><dt>Estado</dt><dd>{isEditing ? 'Publicada · editando' : 'Borrador nuevo'}</dd></div>
          <div><dt>Autor</dt><dd>{author}</dd></div>
          <div><dt>Palabras</dt><dd>{stats.words}</dd></div>
          <div><dt>Lectura</dt><dd>{stats.minutes} min</dd></div>
          <div><dt>Título</dt><dd>{title.length}/80</dd></div>
          <div><dt>Bajada</dt><dd>{subtitle.length}/140</dd></div>
        </dl>
      </Section>

      <Section title="Categoría">
        <select className="form-control" value={meta.category} onChange={e => {
          const found = CATEGORIES.find(([c]) => c === e.target.value);
          setMeta({ category: e.target.value, emoji: found ? found[1] : meta.emoji });
        }}>
          {CATEGORIES.map(([c, e]) => <option key={c} value={c}>{e} {c}</option>)}
        </select>
        <div className="ne-field-label">Ícono</div>
        <div className="ne-emoji-grid">
          {sportsEmojis.map(eo => (
            <button key={eo.emoji} type="button" className={`ne-emoji ${meta.emoji === eo.emoji ? 'is-active' : ''}`} onClick={() => setMeta({ emoji: eo.emoji })} title={eo.label}>
              {eo.emoji}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Foto de portada" id="ne-section-cover">
        {meta.image && (
          <div className="ne-cover-thumb">
            <img src={meta.image} alt="" />
            <button type="button" onClick={() => setMeta({ image: '' })} title="Quitar foto"><Trash2 size={14} /></button>
          </div>
        )}
        <CoverPicker meta={meta} setMeta={setMeta} />
      </Section>

      <Section title="Tarjeta en la portada">
        <div className="ne-field-label">Color de fondo</div>
        <div className="ne-color-grid">
          {pastelColors.map((c, idx) => (
            <button key={c.bg} type="button" className={`ne-color ${meta.colorIndex === idx ? 'is-active' : ''}`} style={{ backgroundColor: c.bg, color: c.text }} onClick={() => setMeta({ colorIndex: idx })} aria-label={`Color ${idx + 1}`}>
              {meta.colorIndex === idx && <Check size={14} />}
            </button>
          ))}
        </div>

        <div className="ne-field-label">Tamaño en el mosaico</div>
        <select className="form-control" value={meta.gridSpan} onChange={e => setMeta({ gridSpan: e.target.value })}>
          <option value="normal">Normal (1×1)</option>
          <option value="wide">Principal — Grande (2×2)</option>
          <option value="tall">Destacado vertical (1×2)</option>
          <option value="2x1">Ancho (2×1)</option>
        </select>

        <div className="ne-field-label">Stickers <span>{meta.stickers.length}/3</span></div>
        <div className="ne-sticker-add">
          <input className="form-control" type="text" maxLength={14} placeholder="Crear sticker…" value={customSticker}
            onChange={e => setCustomSticker(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSticker(); } }} />
          <button type="button" className="btn" onClick={addCustomSticker} disabled={!customSticker.trim() || meta.stickers.length >= 3}><Plus size={14} /></button>
        </div>
        <div className="sticker-chips">
          {allStickers.map(s => {
            const active = meta.stickers.includes(s);
            return (
              <button key={s} type="button" className={`sticker-chip ${active ? 'active' : ''}`} onClick={() => toggleSticker(s)}
                disabled={!active && meta.stickers.length >= 3} style={{ opacity: (!active && meta.stickers.length >= 3) ? 0.4 : 1 }}>
                {s} {active && !defaultStickers.includes(s) && <X size={10} />}
              </button>
            );
          })}
        </div>
      </Section>
    </div>
  );
}

// Gutenberg-style pre-publish check
export function PublishPanel({ title, subtitle, meta, author, stats, isEditing, onConfirm, onCancel }) {
  const checks = [
    { ok: title.trim().length > 0, label: 'Tiene título', required: true },
    { ok: stats.words > 0, label: 'Tiene contenido', required: true },
    { ok: subtitle.trim().length > 0, label: 'Tiene bajada' },
    { ok: !!meta.image, label: 'Tiene foto de portada' },
    { ok: stats.words >= 150, label: `Extensión adecuada (${stats.words} palabras)` },
  ];
  const blocked = checks.some(c => c.required && !c.ok);

  return (
    <div className="ne-settings ne-publish">
      <div className="ne-publish-head">
        <h3>{isEditing ? '¿Guardar los cambios?' : '¿Lista para publicar?'}</h3>
        <p>Revisá estos puntos antes de que la nota salga en la portada.</p>
      </div>
      <ul className="ne-checklist">
        {checks.map(c => (
          <li key={c.label} className={c.ok ? 'is-ok' : c.required ? 'is-error' : 'is-warn'}>
            {c.ok ? <CircleCheck size={16} /> : <CircleAlert size={16} />}
            <span>{c.label}{!c.ok && c.required ? ' — obligatorio' : ''}</span>
          </li>
        ))}
      </ul>
      <div className="ne-field-label">Así se verá en la portada</div>
      <CardPreview title={title} meta={meta} author={author} />
      <div className="ne-publish-actions">
        <button type="button" className="btn btn-primary" disabled={blocked} onClick={onConfirm}>
          <Rocket size={15} /> {isEditing ? 'Guardar cambios' : 'Publicar ahora'}
        </button>
        <button type="button" className="btn" onClick={onCancel}>Seguir editando</button>
      </div>
    </div>
  );
}
