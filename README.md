# Mi Checklist Musical

PWA para crear y administrar listas musicales. Esta entrega parte de la versión de producción v11.1 y contiene una refactorización inicial v11.2.

## Estructura

- `index.html`: estructura y vistas principales.
- `css/styles.css`: estilos de la aplicación.
- `js/app.js`: lógica de la aplicación.
- `sw.js`: caché offline y ciclo de actualización de la PWA.
- `manifest.webmanifest`: configuración de instalación.
- `checklist-musical-*.png`, `icon-*.png`: iconos conservados de la versión base.

## Datos y compatibilidad

- La clave de almacenamiento local sigue siendo `miChecklistMusical_v1`.
- Se conserva el formato JSON de respaldo `{ "lists": [...] }`.
- La restauración valida la estructura completa antes de reemplazar los datos actuales.
- Se conservan los elementos anidados hasta cinco niveles y la sección Opcionales.
- No hay sincronización automática entre dispositivos.

## Pruebas recomendadas antes de publicar

1. Abrir la app y comprobar que aparecen las listas existentes.
2. Crear, editar, duplicar y eliminar una lista.
3. Añadir elementos, subelementos y Opcionales; marcar y desmarcar.
4. Exportar un respaldo y restaurarlo.
5. Intentar restaurar un JSON inválido y confirmar que los datos actuales permanecen intactos.
6. Probar modo offline y el aviso de actualización en una copia de prueba.

Esta entrega no está desplegada. La rama `main` de producción no fue modificada.


## v11.3 — separación inicial de módulos

- `js/app.js`: arranque y coordinación de la interfaz.
- `js/state.js`: clave histórica de almacenamiento e iconos disponibles.
- `js/storage.js`: lectura y escritura de `localStorage`.
- `js/utils.js`: utilidades compartidas, normalización y recorridos de elementos.
- `css/styles.css`: estilos de la aplicación.

Se mantiene la clave `miChecklistMusical_v1` para conservar los datos existentes.


## v11.4 — Blue Stage

- Fondo cinematográfico con iluminación azul y blanca creado con gradientes CSS, sin imágenes externas.
- Tarjetas translúcidas con desenfoque y bordes azulados.
- Contraste reforzado para mantener la lectura.
- Sin cambios en lógica, almacenamiento ni formato de respaldos.


## v11.4.1 — corrección de actualización PWA

- Actualizada la URL de registro del Service Worker a `sw.js?v=25` para forzar la comprobación del script actualizado.
- Incrementada la caché a `mi-checklist-musical-v27` para instalar un app shell nuevo que incluye `css/styles.css` Blue Stage.
- Incrementada la versión de referencia del manifiesto.
- Sin cambios en los datos, módulos de negocio ni diseño Blue Stage.


## v11.4.2 — Blue Stage refinado

- Refuerzo de focos blancos y haces azules laterales mediante gradientes CSS.
- Añadidos neblina ambiental y reflejos suaves de escenario en la zona inferior.
- Se mantienen tarjetas translúcidas y contraste de lectura.
- Sin imágenes externas ni cambios en la lógica de la aplicación.
- Actualización PWA: registro `sw.js?v=26`, caché `mi-checklist-musical-v28`.
