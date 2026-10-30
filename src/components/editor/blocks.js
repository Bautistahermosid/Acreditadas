import {
  Pilcrow, Heading2, Heading3, Heading4, List, ListOrdered, ListChecks,
  Quote, Minus, ImageIcon, Link2, SquarePlay, Table, Code2,
} from 'lucide-react';

// Block catalogue shared by the "/" menu and the "+ Insertar" inserter.
// `run` receives the editor plus helpers that need UI (file picker, prompts).
export const BLOCKS = [
  { id: 'p',     group: 'Texto', label: 'Párrafo',          hint: 'Texto normal',                 icon: Pilcrow,     keywords: 'parrafo texto p',
    run: (e) => e.chain().focus().setParagraph().run() },
  { id: 'h2',    group: 'Texto', label: 'Título grande',    hint: 'Sección principal',            icon: Heading2,    keywords: 'titulo h2 encabezado heading',
    run: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
  { id: 'h3',    group: 'Texto', label: 'Título mediano',   hint: 'Subsección',                   icon: Heading3,    keywords: 'titulo h3 subtitulo heading',
    run: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
  { id: 'h4',    group: 'Texto', label: 'Título chico',     hint: 'Antetítulo o volanta',         icon: Heading4,    keywords: 'titulo h4 volanta heading',
    run: (e) => e.chain().focus().setHeading({ level: 4 }).run() },
  { id: 'ul',    group: 'Texto', label: 'Lista con viñetas', hint: 'Puntos sin orden',            icon: List,        keywords: 'lista viñetas bullet ul',
    run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: 'ol',    group: 'Texto', label: 'Lista numerada',   hint: '1, 2, 3…',                     icon: ListOrdered, keywords: 'lista numerada ordenada ol',
    run: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: 'task',  group: 'Texto', label: 'Lista de tareas',  hint: 'Casillas para tildar',         icon: ListChecks,  keywords: 'tareas checklist todo check',
    run: (e) => e.chain().focus().toggleTaskList().run() },
  { id: 'quote', group: 'Texto', label: 'Cita',             hint: 'Declaración de un protagonista', icon: Quote,     keywords: 'cita quote blockquote declaracion',
    run: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: 'code',  group: 'Texto', label: 'Código',           hint: 'Texto monoespaciado',          icon: Code2,       keywords: 'codigo code pre',
    run: (e) => e.chain().focus().toggleCodeBlock().run() },

  { id: 'img',   group: 'Multimedia', label: 'Imagen',            hint: 'Subir desde tu equipo',  icon: ImageIcon, keywords: 'imagen foto subir upload image',
    run: (e, ui) => ui.pickImage() },
  { id: 'imgurl', group: 'Multimedia', label: 'Imagen por URL',   hint: 'Pegar un enlace',        icon: Link2,     keywords: 'imagen foto url enlace link',
    run: (e, ui) => ui.prompt('URL de la imagen', 'https://…', (src) => e.chain().focus().setImage({ src }).run()) },
  { id: 'yt',    group: 'Multimedia', label: 'Video de YouTube',  hint: 'Insertar un video',      icon: SquarePlay,   keywords: 'video youtube embed',
    run: (e, ui) => ui.prompt('Link del video de YouTube', 'https://youtube.com/watch?v=…', (src) => e.chain().focus().setYoutubeVideo({ src }).run()) },

  { id: 'hr',    group: 'Diseño', label: 'Separador',  hint: 'Línea divisoria',           icon: Minus, keywords: 'separador linea divisor hr',
    run: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: 'table', group: 'Diseño', label: 'Tabla',      hint: 'Resultados, posiciones…', icon: Table, keywords: 'tabla table posiciones resultados',
    run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
];

const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function filterBlocks(query) {
  const q = normalize(query.trim());
  if (!q) return BLOCKS;
  return BLOCKS.filter(b => normalize(`${b.label} ${b.keywords}`).includes(q));
}
