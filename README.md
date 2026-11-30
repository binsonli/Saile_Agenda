# SaileReservas

Primera versión visual del calendario de reservas de Saile iE.

## Estado actual
- Calendario mensual adaptable a celular.
- Permite habilitar cualquier día futuro (lunes a domingo), sin restricción por día de la semana.
- Una selección por fecha en la interfaz.
- Formulario visual de solicitud.

**Importante:** esta versión es solo un prototipo de interfaz. Todavía no guarda reservas ni sincroniza datos entre modelos. Eso se implementará al conectar Supabase.

## Archivos
- `index.html`: estructura.
- `styles.css`: diseño visual.
- `app.js`: calendario e interacciones.

## Publicación en GitHub Pages
1. Crear un repositorio llamado `SaileReservas`.
2. Subir el contenido de esta carpeta a la raíz del repositorio.
3. En GitHub: Settings → Pages.
4. En "Build and deployment", elegir "Deploy from a branch".
5. Seleccionar `main` y `/ (root)`, y guardar.


## Corrección de reserva
Antes de probar reservas, ejecuta `fix-booking-function.sql` en Supabase SQL Editor. Esta versión marca la fecha como no disponible al completar una reserva.


## Actualización: datos de cada reserva

Para activar el tipo de reserva, turno y anotaciones:

1. Abrí Supabase → SQL Editor.
2. Ejecutá una sola vez el archivo `actualizar-datos-reserva.sql` incluido en este proyecto.
3. Publicá/reemplazá los archivos del proyecto en GitHub Pages.
4. Abrí el sitio y hacé una reserva de prueba.
5. Entrá al panel `admin.html`: cada reserva mostrará el tipo de trabajo, el turno y las anotaciones.

El formulario ofrece sesión fotográfica, sesión videográfica, creación de contenido, evento social, evento institucional/empresarial y otro. El turno puede ser mañana, tarde, noche o a coordinar. Las anotaciones son opcionales (hasta 1200 caracteres).


## Selector rápido de fechas en administración

En el panel de administración podés marcar directamente los números de los días en un calendario mensual. La selección admite varias fechas y se confirma con un único botón. Los días pasados y los que ya tienen reservas aparecen deshabilitados. Se permiten todos los días de la semana, incluidos sábados y domingos.
