import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder, CharacterCount } from '@tiptap/extensions';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Youtube from '@tiptap/extension-youtube';
import Typography from '@tiptap/extension-typography';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import { TableKit } from '@tiptap/extension-table';
import {
  ArrowLeft, Eye, PenLine, PanelRight, Maximize2, Minimize2, Monitor, Smartphone,
  Bold, Italic, Underline, Strikethrough, Highlighter, Link, Unlink, Heading2, Heading3, Quote,
  CornerDownLeft, ImagePlus, Trash2, Settings2, Rocket, Clock, User, Calendar,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import EditorToolbar, { ToolButton } from './EditorToolbar';
import NoteSettings, { PublishPanel } from './NoteSettings';
import { filterBlocks } from './blocks';
import { CATEGORIES, draftKey, readDraft, metaFromNote } from './noteData';
import { pastelColors } from '../../data/initialData';
import { plainToHtml, sanitizeHtml, compressImage, readingMinutes } from '../../utils/richContent';
import './editor.css';

// Created once: new instances on every render would make Tiptap reconfigure (and loop)
const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4] },
    link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
  }),
  Placeholder.configure({
    placeholder: ({ node }) => node.type.name === 'heading'
      ? 'Título de la sección'
      : 'Escribí la nota… o presioná "/" para insertar títulos, fotos, videos y más',
  }),
  CharacterCount,
  Highlight,
  Typography,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  Image.configure({ allowBase64: true }),
  Youtube.configure({ nocookie: true, width: 640, height: 360 }),
  TaskList,
  TaskItem.configure({ nested: true }),
  TableKit.configure({ table: { resizable: false } }),
];

// Text selections and images get the floating toolbar
const shouldShowBubble = ({ editor: ed, state, from, to }) => {
  if (!ed.isEditable || ed.isActive('codeBlock')) return false;
  if (ed.isActive('image')) return true;
  return from !== to && state.doc.textBetween(from, to).trim().length > 0;
};

const formatTime = (ts) => new Date(ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

const normalizeUrl = (url) => {
  const u = url.trim();
  if (!u || /^(https?:|mailto:|tel:|\/|#)/i.test(u)) return u;
  return `https://${u}`;
};

// Textarea that grows with its content (title / subtitle)
function AutoTextarea({ className, value, onChange, onEnter, inputRef, ...props }) {
  const localRef = useRef(null);
  const ref = inputRef || localRef;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value, ref]);
  return (
    <textarea
      ref={ref} rows={1} className={className} value={value}
      onChange={e => onChange(e.target.value.replace(/\n/g, ' '))}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onEnter?.(); } }}
      {...props}
    />
  );
}

export default function NoteEditor({ note, session, onPublish, onUpdate, onBack, onClose }) {
  const isEditing = !!note;
  const noteId = note?.id;
  const author = note?.author || session?.name || 'Redactor';

  const [title, setTitle] = useState(note?.title || '');
  const [subtitle, setSubtitle] = useState(note?.subtitle || '');
  const [meta, setMetaState] = useState(() => metaFromNote(note));
  const [panel, setPanel] = useState(() => (window.innerWidth > 1100 ? 'settings' : null));
  const [mode, setMode] = useState('edit');
  const [device, setDevice] = useState('desktop');
  const [focusMode, setFocusMode] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [pendingDraft, setPendingDraft] = useState(() => readDraft(note?.id));
  const [contentVersion, setContentVersion] = useState(0);
  const [slash, setSlash] = useState(null); // { query, range, coords }
  const [slashIndex, setSlashIndex] = useState(0);
  const [linkDraft, setLinkDraft] = useState(null);
  const [dialog, setDialog] = useState(null); // { label, placeholder, onSubmit }
  const [dialogValue, setDialogValue] = useState('');
  const [toast, setToast] = useState(null);
  const [canvasEl, setCanvasEl] = useState(null);

  const subtitleRef = useRef(null);
  const titleRef = useRef(null);
  const imageInputRef = useRef(null);
  const slashRef = useRef({ state: null, index: 0, items: [], dismissedAt: null });
  const actionsRef = useRef({});

  const setMeta = useCallback((patch) => {
    setMetaState(prev => ({ ...prev, ...patch }));
    setDirty(true);
  }, []);

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Slash menu ────────────────────────────────────────────────
  const updateSlash = useCallback((ed) => {
    const { selection } = ed.state;
    const { $from } = selection;
    const text = selection.empty && $from.parent.type.name === 'paragraph'
      ? $from.parent.textBetween(0, $from.parentOffset, undefined, '￼')
      : '';
    const match = /^\/([^\s/]{0,24})$/.exec(text);
    const start = $from.start();
    if (!match || slashRef.current.dismissedAt === start) {
      if (!match) slashRef.current.dismissedAt = null;
      if (slashRef.current.state) { slashRef.current.state = null; setSlash(null); }
      return;
    }
    const coords = ed.view.coordsAtPos($from.pos);
    const next = { query: match[1], range: { from: start, to: $from.pos }, coords };
    if (slashRef.current.state?.query !== next.query) { slashRef.current.index = 0; setSlashIndex(0); }
    slashRef.current.state = next;
    setSlash(next);
  }, []);

  const slashItems = useMemo(() => (slash ? filterBlocks(slash.query) : []), [slash]);
  useLayoutEffect(() => { slashRef.current.items = slashItems; }, [slashItems]);

  // ── Editor ───────────────────────────────────────────────────
  const [initialContent] = useState(() => plainToHtml(note?.content || ''));
  const [editorProps] = useState(() => ({
    attributes: { class: 'article-content rich-content ne-prose', spellcheck: 'true', 'aria-label': 'Contenido de la nota' },
    handleKeyDown: (view, event) => {
      const s = slashRef.current;
      if (s.state && s.items.length) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          const dir = event.key === 'ArrowDown' ? 1 : -1;
          s.index = (s.index + dir + s.items.length) % s.items.length;
          setSlashIndex(s.index);
          return true;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          actionsRef.current.runSlash(s.items[s.index]);
          return true;
        }
      }
      if (s.state && event.key === 'Escape') {
        s.dismissedAt = s.state.range.from;
        s.state = null;
        setSlash(null);
        return true;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        actionsRef.current.openLink();
        return true;
      }
      return false;
    },
    handlePaste: (view, event) => {
      const files = [...(event.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
      if (!files.length) return false;
      event.preventDefault();
      files.forEach(f => actionsRef.current.insertImageFile(f));
      return true;
    },
    handleDrop: (view, event, slice, moved) => {
      const files = [...(event.dataTransfer?.files || [])].filter(f => f.type.startsWith('image/'));
      if (moved || !files.length) return false;
      event.preventDefault();
      const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
      files.forEach(f => actionsRef.current.insertImageFile(f, pos));
      return true;
    },
  }));

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initialContent,
    shouldRerenderOnTransaction: true,
    editorProps,
    onUpdate: () => { setDirty(true); setContentVersion(v => v + 1); },
    onTransaction: ({ editor: ed }) => updateSlash(ed),
    onSelectionUpdate: () => setLinkDraft(null),
  });

  // Must stay referentially stable: BubbleMenu dispatches a transaction whenever it changes
  const bubbleOptions = useMemo(() => ({ placement: 'top', offset: 8, scrollTarget: canvasEl || undefined }), [canvasEl]);

  // ── Actions that need UI ─────────────────────────────────────
  const askFor = useCallback((label, placeholder, onSubmit) => {
    setDialogValue('');
    setDialog({ label, placeholder, onSubmit });
  }, []);

  const insertImageFile = useCallback(async (file, pos) => {
    if (!editor) return;
    try {
      const src = await compressImage(file);
      const chain = editor.chain().focus();
      (pos != null ? chain.insertContentAt(pos, { type: 'image', attrs: { src } }) : chain.setImage({ src })).run();
    } catch {
      showToast('No se pudo leer la imagen.', 'error');
    }
  }, [editor, showToast]);

  const ui = useMemo(() => ({
    pickImage: () => imageInputRef.current?.click(),
    prompt: askFor,
  }), [askFor]);

  const runBlock = useCallback((block) => block.run(editor, ui), [editor, ui]);

  const runSlash = useCallback((block) => {
    const s = slashRef.current.state;
    if (!editor || !s) return;
    editor.chain().focus().deleteRange(s.range).run();
    slashRef.current.state = null;
    setSlash(null);
    runBlock(block);
  }, [editor, runBlock]);

  const openLink = useCallback(() => {
    if (!editor) return;
    if (editor.isActive('link')) editor.chain().focus().extendMarkRange('link').run();
    if (editor.state.selection.empty) {
      askFor('Dirección del enlace', 'https://…', (href) => {
        const url = normalizeUrl(href);
        editor.chain().focus().insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href: url } }] }).run();
      });
      return;
    }
    setLinkDraft(editor.getAttributes('link').href || '');
  }, [editor, askFor]);

  const applyLink = () => {
    const url = normalizeUrl(linkDraft || '');
    const chain = editor.chain().focus().extendMarkRange('link');
    (url ? chain.setLink({ href: url }) : chain.unsetLink()).run();
    setLinkDraft(null);
  };

  useEffect(() => {
    actionsRef.current = { runSlash, openLink, insertImageFile };
  }, [runSlash, openLink, insertImageFile]);

  // Keep the slash menu glued to the caret while the canvas scrolls
  useEffect(() => {
    if (!canvasEl || !editor) return;
    const onScroll = () => { if (slashRef.current.state) updateSlash(editor); };
    canvasEl.addEventListener('scroll', onScroll, { passive: true });
    return () => canvasEl.removeEventListener('scroll', onScroll);
  }, [canvasEl, editor, updateSlash]);

  // ── Stats ────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const words = editor?.storage.characterCount.words() ?? 0;
    const characters = editor?.storage.characterCount.characters() ?? 0;
    return { words, characters, minutes: readingMinutes(words) };
    // contentVersion re-reads the counters after each edit
  }, [editor, contentVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Local autosave ───────────────────────────────────────────
  const saveDraft = useCallback(() => {
    if (!editor) return;
    const ts = Date.now();
    try {
      localStorage.setItem(draftKey(noteId), JSON.stringify({ title, subtitle, meta, content: editor.getHTML(), savedAt: ts }));
      setSavedAt(ts);
    } catch {
      showToast('No se pudo guardar el borrador (¿fotos muy pesadas?).', 'error');
    }
  }, [editor, noteId, title, subtitle, meta, showToast]);

  useEffect(() => {
    if (!dirty || pendingDraft) return;
    const t = setTimeout(saveDraft, 800);
    return () => clearTimeout(t);
  }, [dirty, pendingDraft, saveDraft, contentVersion]);

  const restoreDraft = () => {
    const d = pendingDraft;
    setTitle(d.title || '');
    setSubtitle(d.subtitle || '');
    setMetaState({ ...metaFromNote(note), ...d.meta });
    editor?.commands.setContent(d.content || '');
    setPendingDraft(null);
    setSavedAt(d.savedAt);
    setDirty(true);
    showToast('Borrador recuperado.');
  };

  const discardDraft = () => {
    localStorage.removeItem(draftKey(note?.id));
    setPendingDraft(null);
  };

  // ── Publish ──────────────────────────────────────────────────
  const buildNote = () => {
    const color = pastelColors[meta.colorIndex] || pastelColors[0];
    return {
      title: title.trim(),
      subtitle: subtitle.trim() || 'Nota deportiva publicada recientemente.',
      category: meta.category,
      content: editor.getHTML(),
      bgColor: color.bg,
      textColor: color.text,
      emoji: meta.emoji,
      image: meta.image,
      stickers: meta.stickers,
      gridSpan: meta.gridSpan,
    };
  };

  const validate = () => {
    if (!title.trim()) { showToast('Falta el título de la nota.', 'error'); titleRef.current?.focus(); return false; }
    if (!editor || editor.isEmpty) { showToast('La nota no tiene contenido todavía.', 'error'); editor?.commands.focus(); return false; }
    return true;
  };

  const confirmPublish = () => {
    if (!validate()) return;
    if (isEditing) {
      onUpdate({ ...note, ...buildNote() });
    } else {
      onPublish({
        id: `news-${Date.now()}`,
        ...buildNote(),
        author,
        date: new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'short' }),
        reads: 0,
      });
    }
    localStorage.removeItem(draftKey(note?.id));
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, zIndex: 3000, colors: ['#e9e2d4', '#b87c4f', '#1e1b17', '#fef8ef', '#cb7b3c'] });
    onClose();
  };

  // ── Global shortcuts ─────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveDraft();
        showToast('Borrador guardado en este navegador.');
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setMode(m => (m === 'edit' ? 'preview' : 'edit'));
      } else if (e.key === 'Escape' && !slashRef.current.state) {
        if (dialog) setDialog(null);
        else if (mode === 'preview') setMode('edit');
        else if (focusMode) setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveDraft, showToast, dialog, mode, focusMode]);

  const openCoverSettings = () => {
    setPanel('settings');
    setTimeout(() => document.getElementById('ne-section-cover')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const blockLabel = !editor ? '' :
    editor.isActive('heading', { level: 2 }) ? 'Título grande' :
    editor.isActive('heading', { level: 3 }) ? 'Título mediano' :
    editor.isActive('heading', { level: 4 }) ? 'Título chico' :
    editor.isActive('taskList') ? 'Lista de tareas' :
    editor.isActive('bulletList') ? 'Lista con viñetas' :
    editor.isActive('orderedList') ? 'Lista numerada' :
    editor.isActive('blockquote') ? 'Cita' :
    editor.isActive('codeBlock') ? 'Código' :
    editor.isActive('table') ? 'Tabla' :
    editor.isActive('image') ? 'Imagen' :
    editor.isActive('youtube') ? 'Video' : 'Párrafo';

  const color = pastelColors[meta.colorIndex] || pastelColors[0];
  const statusText = pendingDraft ? 'Borrador pendiente'
    : savedAt ? `Borrador guardado · ${formatTime(savedAt)}`
    : dirty ? 'Cambios sin guardar' : isEditing ? 'Publicada' : 'Nueva nota';

  // Keep the menu clear of the slash popup position near the viewport bottom
  const slashStyle = slash ? (() => {
    const below = slash.coords.bottom + 8;
    const fitsBelow = below + 320 < window.innerHeight;
    return {
      left: Math.min(slash.coords.left, window.innerWidth - 300),
      ...(fitsBelow ? { top: below } : { bottom: window.innerHeight - slash.coords.top + 8 }),
    };
  })() : null;

  return (
    <div className={`ne-editor ${focusMode ? 'is-focus' : ''}`}>
      {/* ── Top bar ── */}
      <header className="ne-topbar">
        <button type="button" className="ne-back" onClick={onBack} title="Volver a mis notas">
          <ArrowLeft size={17} /> <span>Notas</span>
        </button>
        <div className="ne-status">
          <span className={`ne-status-dot ${dirty && !savedAt ? 'is-dirty' : ''}`} />
          <span>{statusText}</span>
        </div>

        <div className="ne-topbar-actions">
          <div className="ne-segmented ne-mode-switch" role="tablist">
            <button type="button" className={mode === 'edit' ? 'is-active' : ''} onClick={() => setMode('edit')}><PenLine size={14} /> <span>Editar</span></button>
            <button type="button" className={mode === 'preview' ? 'is-active' : ''} onClick={() => setMode('preview')} title="Vista previa (Ctrl+Shift+P)"><Eye size={14} /> <span>Vista previa</span></button>
          </div>
          <ToolButton icon={focusMode ? Minimize2 : Maximize2} label={focusMode ? 'Salir del modo foco' : 'Modo foco'} active={focusMode} onClick={() => setFocusMode(f => !f)} />
          <ToolButton icon={PanelRight} label="Configuración de la nota" active={panel === 'settings'} onClick={() => setPanel(p => (p === 'settings' ? null : 'settings'))} />
          <button type="button" className="btn btn-primary ne-publish-btn" onClick={() => { if (validate()) setPanel('publish'); }}>
            <Rocket size={15} /> <span>{isEditing ? 'Actualizar' : 'Publicar'}</span>
          </button>
        </div>
      </header>

      {mode === 'edit' && <EditorToolbar editor={editor} onInsert={runBlock} onLink={openLink} />}

      {pendingDraft && (
        <div className="ne-banner">
          <span>Tenés un borrador sin publicar de esta nota, guardado el {new Date(pendingDraft.savedAt).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.</span>
          <button type="button" className="btn btn-primary" onClick={restoreDraft}>Recuperar</button>
          <button type="button" className="btn" onClick={discardDraft}>Descartar</button>
        </div>
      )}

      <div className="ne-body">
        {/* ── Canvas ── */}
        <div className="ne-canvas" ref={setCanvasEl} hidden={mode !== 'edit'}>
          <div className="ne-page">
            {meta.image ? (
              <div className="ne-cover">
                <img src={meta.image} alt="" />
                <div className="ne-cover-actions">
                  <button type="button" onClick={openCoverSettings}><ImagePlus size={14} /> Cambiar</button>
                  <button type="button" onClick={() => setMeta({ image: '' })}><Trash2 size={14} /> Quitar</button>
                </div>
              </div>
            ) : (
              <button type="button" className="ne-add-cover" onClick={openCoverSettings}><ImagePlus size={16} /> Agregar foto de portada</button>
            )}

            <div className="ne-kicker">
              <select value={meta.category} onChange={e => {
                const found = CATEGORIES.find(([c]) => c === e.target.value);
                setMeta({ category: e.target.value, emoji: found ? found[1] : meta.emoji });
              }} aria-label="Categoría" style={{ backgroundColor: color.bg, color: color.text }}>
                {CATEGORIES.map(([c, e]) => <option key={c} value={c}>{e} {c}</option>)}
              </select>
              <span>Por {author}</span>
            </div>

            <AutoTextarea
              inputRef={titleRef}
              className="ne-title" placeholder="Título de la nota" maxLength={80}
              value={title} onChange={v => { setTitle(v); setDirty(true); }}
              onEnter={() => subtitleRef.current?.focus()}
              autoFocus={!isEditing}
            />
            {title.length > 60 && <div className="ne-counter">{title.length}/80</div>}
            <AutoTextarea
              inputRef={subtitleRef}
              className="ne-subtitle" placeholder="Bajada: resumí la nota en una o dos líneas…" maxLength={140}
              value={subtitle} onChange={v => { setSubtitle(v); setDirty(true); }}
              onEnter={() => editor?.commands.focus('start')}
            />

            <EditorContent editor={editor} className="ne-content" />

            {editor && (
              <BubbleMenu
                editor={editor}
                className="ne-bubble"
                options={bubbleOptions}
                shouldShow={shouldShowBubble}
              >
                {editor.isActive('image') ? (
                  <>
                    <button type="button" className="ne-tool ne-tool-wide" onClick={() => askFor('Texto alternativo (describe la foto)', 'Ej: Messi festeja el gol', (alt) => editor.chain().focus().updateAttributes('image', { alt }).run())}>
                      Texto alternativo
                    </button>
                    <ToolButton icon={Trash2} label="Quitar imagen" onClick={() => editor.chain().focus().deleteSelection().run()} />
                  </>
                ) : linkDraft !== null ? (
                  <form className="ne-link-form" onSubmit={e => { e.preventDefault(); applyLink(); }}>
                    <input autoFocus type="text" placeholder="Pegá o escribí un enlace…" value={linkDraft} onChange={e => setLinkDraft(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); setLinkDraft(null); editor.commands.focus(); } }} />
                    <button type="submit" className="ne-tool" title="Aplicar"><CornerDownLeft size={15} /></button>
                    {editor.isActive('link') && (
                      <button type="button" className="ne-tool" title="Quitar enlace" onClick={() => { editor.chain().focus().extendMarkRange('link').unsetLink().run(); setLinkDraft(null); }}><Unlink size={15} /></button>
                    )}
                  </form>
                ) : (
                  <>
                    <ToolButton icon={Bold} label="Negrita" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} />
                    <ToolButton icon={Italic} label="Cursiva" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} />
                    <ToolButton icon={Underline} label="Subrayado" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} />
                    <ToolButton icon={Strikethrough} label="Tachado" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} />
                    <ToolButton icon={Highlighter} label="Resaltar" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()} />
                    <ToolButton icon={Link} label="Enlace" active={editor.isActive('link')} onClick={openLink} />
                    <span className="ne-sep" />
                    <ToolButton icon={Heading2} label="Título grande" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
                    <ToolButton icon={Heading3} label="Título mediano" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
                    <ToolButton icon={Quote} label="Cita" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
                  </>
                )}
              </BubbleMenu>
            )}
          </div>
        </div>

        {/* ── Preview ── */}
        {mode === 'preview' && (
          <div className="ne-preview">
            <div className="ne-preview-bar">
              <div className="ne-segmented">
                <button type="button" className={device === 'desktop' ? 'is-active' : ''} onClick={() => setDevice('desktop')}><Monitor size={14} /> <span>Escritorio</span></button>
                <button type="button" className={device === 'mobile' ? 'is-active' : ''} onClick={() => setDevice('mobile')}><Smartphone size={14} /> <span>Celular</span></button>
              </div>
            </div>
            <div className={`ne-preview-frame is-${device}`}>
              <article className="ne-preview-article">
                <div className="article-hero" style={{ backgroundColor: color.bg, color: color.text }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                    <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.45)', color: color.text, display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.8rem', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 600 }}>
                      <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{meta.emoji}</span> {meta.category}
                    </span>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      {meta.stickers.map(s => <span key={s} className="ne-mini-sticker">{s}</span>)}
                    </div>
                  </div>
                  {meta.image && <div className="article-image-container"><img src={meta.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>}
                  <h1 className="article-title">{title || 'Sin título'}</h1>
                  <p className="article-subtitle">{subtitle}</p>
                </div>
                <div className="article-body-container">
                  <div className="article-details">
                    <span><User size={14} /> Por {author}</span>
                    <span><Calendar size={14} /> {new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })}</span>
                    <span><Clock size={14} /> {stats.minutes} min de lectura</span>
                  </div>
                  <div className="article-content rich-content" dangerouslySetInnerHTML={{ __html: sanitizeHtml(editor?.getHTML() || '') }} />
                </div>
              </article>
            </div>
          </div>
        )}

        {/* ── Sidebar ── */}
        {panel && (
          <aside className="ne-sidebar" aria-label={panel === 'publish' ? 'Publicar' : 'Configuración de la nota'}>
            <div className="ne-sidebar-head">
              <span>{panel === 'publish' ? <><Rocket size={14} /> Publicar</> : <><Settings2 size={14} /> Nota</>}</span>
              <button type="button" className="ne-tool" onClick={() => setPanel(null)} aria-label="Cerrar panel">✕</button>
            </div>
            {panel === 'publish' ? (
              <PublishPanel title={title} subtitle={subtitle} meta={meta} author={author} stats={stats} isEditing={isEditing}
                onConfirm={confirmPublish} onCancel={() => setPanel('settings')} />
            ) : (
              <NoteSettings title={title} subtitle={subtitle} meta={meta} setMeta={setMeta} author={author} stats={stats} isEditing={isEditing} />
            )}
          </aside>
        )}
      </div>

      {/* ── Status bar ── */}
      <footer className="ne-statusbar">
        <span>{mode === 'edit' ? blockLabel : 'Vista previa'}</span>
        <span>{stats.words} palabras · {stats.characters} caracteres · {stats.minutes} min de lectura</span>
      </footer>

      {/* ── Slash menu ── */}
      {slash && mode === 'edit' && (
        <div className="ne-slash" style={slashStyle} role="listbox" onMouseDown={e => e.preventDefault()}>
          {slashItems.length === 0 ? (
            <div className="ne-slash-empty">Sin resultados para “{slash.query}”</div>
          ) : slashItems.map((b, i) => (
            <button key={b.id} type="button" role="option" aria-selected={i === slashIndex}
              className={`ne-slash-item ${i === slashIndex ? 'is-active' : ''}`}
              ref={el => { if (i === slashIndex) el?.scrollIntoView({ block: 'nearest' }); }}
              onMouseEnter={() => { slashRef.current.index = i; setSlashIndex(i); }}
              onClick={() => runSlash(b)}>
              <span className="ne-slash-icon"><b.icon size={17} /></span>
              <span className="ne-slash-text"><strong>{b.label}</strong><small>{b.hint}</small></span>
            </button>
          ))}
        </div>
      )}

      {/* ── Prompt dialog (links, image URL, video) ── */}
      {dialog && (
        <div className="ne-dialog-backdrop" onMouseDown={() => setDialog(null)}>
          <form className="ne-dialog" onMouseDown={e => e.stopPropagation()} onSubmit={e => {
            e.preventDefault();
            const v = dialogValue.trim();
            setDialog(null);
            if (v) dialog.onSubmit(v);
          }}>
            <label htmlFor="ne-dialog-input">{dialog.label}</label>
            <input id="ne-dialog-input" className="form-control" autoFocus placeholder={dialog.placeholder} value={dialogValue} onChange={e => setDialogValue(e.target.value)} />
            <div className="ne-dialog-actions">
              <button type="button" className="btn" onClick={() => setDialog(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={!dialogValue.trim()}>Insertar</button>
            </div>
          </form>
        </div>
      )}

      <input ref={imageInputRef} type="file" accept="image/*" multiple hidden onChange={e => {
        [...e.target.files].forEach(f => insertImageFile(f));
        e.target.value = '';
      }} />

      {toast && <div key={toast.id} className={`ne-toast is-${toast.tone}`} role="status">{toast.message}</div>}
    </div>
  );
}
