import { pastelColors } from '../../data/initialData';

export const CATEGORIES = [
  ['Fútbol', '⚽'], ['Básquet', '🏀'], ['Tenis', '🎾'], ['Fórmula 1', '🏎️'],
  ['Rugby', '🏉'], ['Hockey', '🏑'], ['Futsal', '🥅'], ['Polideportivo', '🏆'],
];

// Drafts autosave to this browser only, one per note (or 'nueva' for a new one)
export const draftKey = (id) => `acreditadas:borrador:${id || 'nueva'}`;

export function readDraft(id) {
  try { return JSON.parse(localStorage.getItem(draftKey(id))); } catch { return null; }
}

export function metaFromNote(note) {
  if (!note) {
    return { category: 'Fútbol', emoji: '⚽', colorIndex: 0, stickers: [], gridSpan: 'normal', image: '' };
  }
  const colorIndex = pastelColors.findIndex(c => c.bg === note.bgColor);
  return {
    category: note.category, emoji: note.emoji || '⚽', colorIndex: colorIndex !== -1 ? colorIndex : 0,
    stickers: note.stickers || [], gridSpan: note.gridSpan || 'normal', image: note.image || '',
  };
}
