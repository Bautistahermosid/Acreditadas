# Migración de seguridad: Supabase Auth + RLS

Antes, las contraseñas estaban en texto plano en tablas que cualquiera podía leer,
y cualquiera podía escribir en la base. Con esta migración:

- Las contraseñas las guarda y verifica **Supabase Auth**; nunca llegan al navegador.
- **RLS**: cualquiera puede leer noticias, pero solo un redactor logueado puede
  crearlas, editarlas o borrarlas. Los visitantes solo pueden sumar lecturas.
- Crear, borrar y cambiar contraseñas de redactores pasa por la Edge Function
  `admin-users`, que verifica que quien lo pide sea admin.
- Los redactores siguen entrando con su **usuario**. Por dentro se convierte en
  el email `usuario@acreditadas.local` (nunca se manda ningún mail).

Seguí los pasos **en este orden**. Entre el paso 1 y el paso 4, el sitio publicado
va a mostrar las noticias pero nadie va a poder loguearse: es esperado.

## 1. Cerrar la base de datos
Supabase → **SQL Editor** → pegá y corré [`01_rls_y_bloqueo.sql`](01_rls_y_bloqueo.sql).

## 2. Crear tu cuenta de admin
1. Supabase → **Authentication → Users → Add user → Create new user**.
2. Email: `bautista@acreditadas.local` (o el usuario que quieras + `@acreditadas.local`).
   Contraseña: una nueva y fuerte. Tildá **Auto Confirm User**.
3. Abrí [`02_admin_inicial.sql`](02_admin_inicial.sql), revisá usuario, nombre y
   email, y corrélo en el SQL Editor.

## 3. Publicar la Edge Function
Supabase → **Edge Functions → Deploy a new function → Via Editor**:
- Nombre: `admin-users` (exacto).
- Pegá el contenido de [`../functions/admin-users/index.ts`](../functions/admin-users/index.ts).
- Dejá **Verify JWT** activado. Deploy.

## 4. Publicar el sitio
Subí el código nuevo (push a GitHub o como publiques normalmente).

## 5. Migrar a los redactores
1. Entrá al sitio, tocá el logo y logueate con tu usuario de admin.
2. En el panel: **Migrar redactores del sistema viejo → Migrar ahora**.
3. Aparece la lista con las **contraseñas nuevas**. Copiala en ese momento
   (no se vuelve a mostrar) y pasale a cada uno la suya por privado.

## 6. Borrar las tablas viejas
Cuando la migración haya salido bien, corré [`03_limpieza.sql`](03_limpieza.sql).

## Recomendado
- En **Authentication → Sign In / Providers**, desactivá **Allow new users to sign up**.
  Igual, una cuenta sin perfil no tiene permisos, pero así nadie puede crearse una.
- Las contraseñas viejas (`admin2026`, `acreditadas1` y las de la tabla) quedaron
  expuestas: si alguien las usa en otro lado, que las cambie también ahí.
