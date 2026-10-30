import React, { useState, useRef, useEffect } from 'react';
import {
  Undo2, Redo2, Bold, Italic, Underline, Strikethrough, Highlighter, Code, Link,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, List, ListOrdered, ListChecks,
  Quote, RemoveFormatting, Plus, ChevronDown, Rows3, Columns3, Trash2,
} from 'lucide-react';
import { BLOCKS } from './blocks';

export function ToolButton({ icon: Icon, label, shortcut, active, disabled, onClick, children }) {
  return (
    <button
      type="button"
      className={`ne-tool ${active ? 'is-active' : ''}`}
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active ?? undefined}
      disabled={disabled}
      onMouseDown={e => e.preventDefault()}
      onClick={onClick}
    >
      {Icon && <Icon size={16} strokeWidth={2.2} />}
      {children}
    </button>
  );
}

const STYLES = [
  { id: 'p',     label: 'Párrafo',        isActive: e => e.isActive('paragraph'),             run: e => e.chain().focus().setParagraph().run() },
  { id: 'h2',    label: 'Título grande',  isActive: e => e.isActive('heading', { level: 2 }), run: e => e.chain().focus().setHeading({ level: 2 }).run() },
  { id: 'h3',    label: 'Título mediano', isActive: e => e.isActive('heading', { level: 3 }), run: e => e.chain().focus().setHeading({ level: 3 }).run() },
  { id: 'h4',    label: 'Título chico',   isActive: e => e.isActive('heading', { level: 4 }), run: e => e.chain().focus().setHeading({ level: 4 }).run() },
  { id: 'quote', label: 'Cita',           isActive: e => e.isActive('blockquote'),            run: e => e.chain().focus().toggleBlockquote().run() },
  { id: 'code',  label: 'Código',         isActive: e => e.isActive('codeBlock'),             run: e => e.chain().focus().toggleCodeBlock().run() },
];

// Small dropdown that closes on outside click. The menu is position: fixed so the
// horizontally scrolling toolbar (mobile) doesn't clip it.
export function Dropdown({ trigger, children, className = '' }) {
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  const open = pos !== null;
  useEffect(() => {
    if (!open) return;
    const close = (ev) => { if (!ref.current?.contains(ev.target)) setPos(null); };
    const dismiss = () => setPos(null);
    document.addEventListener('mousedown', close);
    window.addEventListener('resize', dismiss);
    return () => { document.removeEventListener('mousedown', close); window.removeEventListener('resize', dismiss); };
  }, [open]);
  const toggle = (e) => {
    if (open) return setPos(null);
    const r = e.currentTarget.getBoundingClientRect();
    setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - 328)) });
  };
  return (
    <div className={`ne-dropdown ${className}`} ref={ref}>
      {trigger({ open, toggle })}
      {open && <div className="ne-dropdown-menu" style={pos} onClick={() => setPos(null)}>{children}</div>}
    </div>
  );
}

export default function EditorToolbar({ editor, onInsert, onLink }) {
  if (!editor) return null;
  const currentStyle = STYLES.slice().reverse().find(s => s.isActive(editor)) || STYLES[0];
  const inTable = editor.isActive('table');
  const groups = [...new Set(BLOCKS.map(b => b.group))];

  return (
    <div className="ne-toolbar" role="toolbar" aria-label="Formato del texto">
      <Dropdown trigger={({ open, toggle }) => (
        <button type="button" className={`ne-insert-btn ${open ? 'is-active' : ''}`} onMouseDown={e => e.preventDefault()} onClick={toggle} title="Insertar bloque">
          <Plus size={16} strokeWidth={2.5} /> <span>Insertar</span>
        </button>
      )} className="ne-inserter">
        {groups.map(g => (
          <div key={g} className="ne-menu-group">
            <div className="ne-menu-label">{g}</div>
            <div className="ne-inserter-grid">
              {BLOCKS.filter(b => b.group === g).map(b => (
                <button key={b.id} type="button" className="ne-inserter-item" onMouseDown={e => e.preventDefault()} onClick={() => onInsert(b)}>
                  <b.icon size={18} />
                  <span>{b.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Dropdown>

      <span className="ne-sep" />
      <ToolButton icon={Undo2} label="Deshacer" shortcut="Ctrl+Z" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()} />
      <ToolButton icon={Redo2} label="Rehacer" shortcut="Ctrl+Shift+Z" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()} />
      <span className="ne-sep" />

      <Dropdown trigger={({ toggle }) => (
        <button type="button" className="ne-style-select" onMouseDown={e => e.preventDefault()} onClick={toggle}>
          {currentStyle.label} <ChevronDown size={14} />
        </button>
      )}>
        {STYLES.map(s => (
          <button key={s.id} type="button" className={`ne-menu-item ne-style-${s.id} ${s === currentStyle ? 'is-active' : ''}`} onMouseDown={e => e.preventDefault()} onClick={() => s.run(editor)}>
            {s.label}
          </button>
        ))}
      </Dropdown>

      <span className="ne-sep" />
      <ToolButton icon={Bold} label="Negrita" shortcut="Ctrl+B" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} />
      <ToolButton icon={Italic} label="Cursiva" shortcut="Ctrl+I" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} />
      <ToolButton icon={Underline} label="Subrayado" shortcut="Ctrl+U" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} />
      <ToolButton icon={Strikethrough} label="Tachado" shortcut="Ctrl+Shift+S" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()} />
      <ToolButton icon={Highlighter} label="Resaltar" shortcut="Ctrl+Shift+H" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()} />
      <ToolButton icon={Code} label="Código en línea" shortcut="Ctrl+E" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()} />
      <ToolButton icon={Link} label="Enlace" shortcut="Ctrl+K" active={editor.isActive('link')} onClick={onLink} />

      <span className="ne-sep" />
      <ToolButton icon={AlignLeft} label="Alinear a la izquierda" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} />
      <ToolButton icon={AlignCenter} label="Centrar" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} />
      <ToolButton icon={AlignRight} label="Alinear a la derecha" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} />
      <ToolButton icon={AlignJustify} label="Justificar" active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()} />

      <span className="ne-sep" />
      <ToolButton icon={List} label="Lista con viñetas" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} />
      <ToolButton icon={ListOrdered} label="Lista numerada" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
      <ToolButton icon={ListChecks} label="Lista de tareas" active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()} />
      <ToolButton icon={Quote} label="Cita" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} />

      <span className="ne-sep" />
      <ToolButton icon={RemoveFormatting} label="Quitar formato" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()} />

      {inTable && (
        <>
          <span className="ne-sep" />
          <span className="ne-toolbar-context">Tabla</span>
          <ToolButton icon={Rows3} label="Agregar fila" onClick={() => editor.chain().focus().addRowAfter().run()}><span className="ne-tool-text">+ Fila</span></ToolButton>
          <ToolButton icon={Columns3} label="Agregar columna" onClick={() => editor.chain().focus().addColumnAfter().run()}><span className="ne-tool-text">+ Col</span></ToolButton>
          <ToolButton label="Borrar fila" onClick={() => editor.chain().focus().deleteRow().run()}><span className="ne-tool-text">− Fila</span></ToolButton>
          <ToolButton label="Borrar columna" onClick={() => editor.chain().focus().deleteColumn().run()}><span className="ne-tool-text">− Col</span></ToolButton>
          <ToolButton icon={Trash2} label="Borrar tabla" onClick={() => editor.chain().focus().deleteTable().run()} />
        </>
      )}
    </div>
  );
}
