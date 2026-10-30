import React, { useState, useEffect } from 'react';
import NoteEditor from './editor/NoteEditor';
import NotesList from './editor/NotesList';

// Full-screen newsroom: a list of notes ("Gestionar") and the block editor.
export default function CardCreator({ isOpen, onClose, onPublish, onUpdateNews, newsList, onDeleteNews, onReorderNews, onSetFeatured, session }) {
  const [view, setView] = useState('editor');
  const [editingNote, setEditingNote] = useState(null);
  const [editorKey, setEditorKey] = useState(0);

  // The page behind shouldn't scroll while the editor is open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  if (!isOpen) return null;

  const openEditor = (note) => {
    setEditingNote(note);
    setEditorKey(k => k + 1);
    setView('editor');
  };

  return (
    <div className="ne-screen" role="dialog" aria-modal="true" aria-label="Área de Redacción">
      {view === 'list' ? (
        <NotesList
          newsList={newsList}
          onNew={() => openEditor(null)}
          onEdit={openEditor}
          onDelete={onDeleteNews}
          onReorder={onReorderNews}
          onSetFeatured={onSetFeatured}
          onClose={onClose}
        />
      ) : (
        <NoteEditor
          key={editorKey}
          note={editingNote}
          session={session}
          onPublish={onPublish}
          onUpdate={onUpdateNews}
          onBack={() => setView('list')}
          onClose={onClose}
        />
      )}
    </div>
  );
}
