<p align="center">
  <img src="public/Logo_nuevo_acreditadas.png" width="180" alt="Acreditadas">
</p>

<h1 align="center">Acreditadas</h1>

<p align="center">
  Portal de noticias deportivas con diseño editorial tipo collage y estética artesanal.<br>
  <a href="https://acreditadas.vercel.app"><strong>acreditadas.vercel.app »</strong></a>
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646cff?logo=vite&logoColor=white">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-000?logo=threedotjs&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-3ecf8e?logo=supabase&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=white">
</p>

---

## Qué es

Acreditadas es un medio de noticias deportivas (fútbol, básquet, tenis, Fórmula 1, rugby, hockey y futsal) que se ve como un diario hecho a mano: recortes de papel, tipografías mezcladas y notas que se despliegan como un bollo de papel.

Los lectores navegan y leen sin cuenta. El equipo de redacción entra desde el logo y publica con un editor de bloques propio.

## Funcionalidades

**Para los lectores**
- **Intro 3D en papel**: cada letra de «Acreditadas» es un recorte que alterna entre un bollo arrugado y una hoja alisada, y reacciona al mouse. La deformación corre en un *vertex shader* de Three.js.
- **Portada en bento grid** con nota destacada, filtros por deporte y buscador.
- **Lectura animada**: la nota se abre desplegándose como un papel arrugado, con los pliegues marcados.
- **Contador de lecturas** por nota.
- Sección **Nuestro equipo** con los redactores y sus redes.

**Para la redacción**
- **Editor de bloques a pantalla completa** (TipTap): títulos, listas, tareas, citas, código, tablas, imágenes (subidas o por URL) y videos de YouTube, con menú `/` para insertar bloques.
- Crear, editar, borrar y **reordenar** las notas de la portada.
- **Panel de admin** para dar de alta redactores, cambiarles la contraseña o darlos de baja.

## Seguridad

- El login usa **Supabase Auth**: las contraseñas no se guardan en tablas propias ni llegan al navegador.
- **Row Level Security** en todas las tablas: cualquiera puede leer noticias, solo un redactor logueado puede escribir, y los visitantes únicamente suman lecturas a través de la función acotada `increment_reads`.
- Las acciones de admin pasan por la Edge Function [`admin-users`](supabase/functions/admin-users/index.ts), que verifica el rol antes de usar la clave de servicio.
- El HTML de las notas se sanitiza con **DOMPurify** antes de mostrarse.

El detalle y los pasos de migración están en [`supabase/seguridad/`](supabase/seguridad/README.md).

## Stack

| Capa | Tecnología |
|---|---|
| Interfaz | React 19, Vite, CSS propio |
| 3D y animación | Three.js (shaders), canvas-confetti |
| Editor | TipTap 3 |
| Datos y auth | Supabase (Postgres, Auth, Edge Functions, RLS) |
| Deploy | Vercel |

## Correrlo localmente

Requisitos: Node.js 20.19+ o 22.12+.

```bash
git clone https://github.com/Bautistahermosid/Acreditadas.git
cd Acreditadas
npm install
npm run dev
```

Abrí http://localhost:5173. Por defecto se conecta al Supabase de producción; sin login solo podés leer.

### Usar tu propio Supabase

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. Reemplazá la URL y la *publishable key* en [`src/supabaseClient.js`](src/supabaseClient.js).
3. Seguí los pasos de [`supabase/seguridad/README.md`](supabase/seguridad/README.md): políticas RLS, primer admin y Edge Function.

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | ESLint |

## Estructura

```
src/
├── App.jsx                 # Portada, filtros, carga y orden de noticias
├── auth.js                 # Sesión y perfiles (Supabase Auth)
├── components/
│   ├── PaperHero.jsx       # Montaje de la intro 3D
│   ├── paperHero/scene.js  # Escena Three.js: letras de papel y shader de arrugado
│   ├── BentoGrid.jsx       # Grilla de la portada
│   ├── NewsCard.jsx        # Tarjeta de noticia
│   ├── ArticleView.jsx     # Lectura con animación de despliegue
│   ├── AdminPanel.jsx      # Gestión de redactores
│   ├── AuthModal.jsx       # Login
│   └── editor/             # Editor de bloques (TipTap)
├── utils/richContent.js    # Sanitizado del contenido
└── data/initialData.js     # Noticias de ejemplo
supabase/
├── functions/admin-users/  # Edge Function para acciones de admin
└── seguridad/              # SQL de RLS, admin inicial y limpieza
```
