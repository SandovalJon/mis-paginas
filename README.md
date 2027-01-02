# Mis páginas · 4.4

[Biblioteca de SandovalJon](https://sandovaljon.github.io/mis-paginas/)

Sitio estático para GitHub Pages. Para probarlo desde la raíz del repositorio ejecuta `python -m http.server 8080` y abre http://localhost:8080/. La carga de los archivos JSON requiere HTTP.

## Biblioteca inteligente 4.4

Abre Acciones rápidas con Ctrl + K o desde Mi biblioteca. La tecla / enfoca la búsqueda. En Filtros puedes combinar categorías, estado y valoración y guardar una colección dinámica. La búsqueda global amplía el alcance fuera del espacio activo. Se respetan los proyectos ocultos y bloqueados. Activa la barra lateral en Diseño y sugerencias en pantallas de 1240 px o más.

En Administración encontrarás el calendario mensual, la clasificación por visitas, los avisos de enlaces, los cambios y un informe descargable. Las páginas con 90 días sin actualizar se señalan para revisión. El estado de los enlaces proviene del catálogo programado. Las URL personales no se consultan automáticamente.

Los perfiles se guardan en el navegador. Se puede renombrar cualquier perfil y borrar los secundarios desde el propio perfil. Escribe un alias para ocultar una ficha tras un PIN. Se desbloquea desde Privacidad y cifrado → Proyectos bloqueados. Los PIN son bloqueos de interfaz. Para restablecer la contraseña del perfil cifrado, entra con la clave de recuperación y abre Privacidad y cifrado → Cambiar contraseña.

### Transferencia entre dispositivos

Desde Mi biblioteca → Copias y sincronización descarga un perfil completo cifrado e impórtalo en otro navegador. Elige un perfil nuevo para mantener separada la biblioteca anterior. La restauración reemplaza los datos comparados. No incluye la contraseña local, la clave de recuperación, el PIN general ni las copias históricas. Si deseas cifrado en el destino, actívalo también allí. Se puede programar una copia local mientras la app permanece abierta. Se conservan las seis copias locales más recientes. La limpieza automática de papelera viene desactivada.

La sincronización manual opcional requiere un servidor WebDAV HTTPS privado con autenticación Basic y un archivo por perfil. Configura CORS para el origen https://sandovaljon.github.io con OPTIONS, GET y PUT, cabeceras Authorization, Content-Type, If-Match e If-None-Match y Access-Control-Expose-Headers para ETag. El servidor debe entregar un ETag fuerte y respetar escrituras condicionales. Usa una contraseña de aplicación diferente de la clave de cifrado. El navegador no guarda esas credenciales en la biblioteca. No hay servidor compartido ni subidas en segundo plano.

Cuando el archivo no exista, confirma la clave y la creación. En consultas posteriores compara las dos versiones y elige cuál conservar. Si otro dispositivo modifica el archivo durante la comparación, vuelve a consultarlo. Los datos no se fusionan automáticamente.

### Publicación

La compilación 44.001 se identifica en la etiqueta build del HTML y en el nombre de caché del service worker. Incrementa esos identificadores y los parámetros de los recursos en cada publicación de código. Conserva juntos los scripts y estilos de una misma compilación.

## Novedades de la 4.3

Abre Mi biblioteca desde la esquina superior izquierda. Los espacios filtran una misma colección. Los perfiles usan bases de datos independientes en el navegador y comparten el catálogo público. El panel de administración reúne actividad, mantenimiento, apariencia, rendimiento y privacidad. Arrastra una imagen sobre una tarjeta para cambiar su portada. En Opciones puedes asignar un estado, valorar el proyecto y escribir su registro de cambios.

El PIN limita la navegación por la interfaz. No protege enlaces públicos. El cifrado opcional protege los datos de la biblioteca y las copias locales en IndexedDB mediante AES-GCM. El catálogo, la caché pública, el nombre del perfil y los archivos exportados por separado quedan fuera. Guarda la clave de recuperación fuera del dispositivo. Si se borra el almacenamiento del navegador, necesitas una copia exportada. Las exportaciones 4.3 incluyen una suma SHA-256 para detectar daños. Activa una contraseña en la exportación para proteger su contenido.

El control programado de enlaces se solicita cada cuatro horas. Las portadas automáticas se vuelven a capturar si cambió el proyecto o falta su imagen. El botón Actualizar fuerza una consulta cuando GitHub lo permite.

## Novedades de la 4.2

Cada sección conserva su búsqueda y sus filtros. El globo activa la búsqueda global. Ctrl+Z deshace y Ctrl+Y rehace dentro de la biblioteca. Los cambios realizados en otras pestañas no vacían el historial de deshacer local. La recuperación de sesión se configura en Ajustes → Biblioteca.

En Carpetas puedes crear subcarpetas, duplicar una carpeta y aplicar reglas de favoritos, fecha, novedades, etiquetas, categoría o proyectos sin abrir. Arrastra una tarjeta a otra carpeta manual para moverla. Cada carpeta recuerda su orden. Un deslizamiento corto hacia la izquierda abre acciones rápidas y uno largo cambia de sección.

Usa el menú de la tarjeta para editar el encuadre, personalizar el color o comparar dos proyectos. La pantalla dividida depende de que cada sitio admita la vista integrada. Ajustes → Apariencia permite importar hasta 40 imágenes por lote. Revisa los nombres de destino antes de confirmar. El recorte guarda el resultado comprimido. Conserva el original si prevés volver a recortarlo.

Ajustes → Privacidad permite activar un PIN local opcional o iniciar una sesión temporal de invitado. El PIN es una barrera de interfaz y no cifra el almacenamiento del navegador ni restringe las URL públicas. La exportación admite una contraseña independiente de 10 caracteres o más. Sin contraseña se descarga JSON legible. Con contraseña se usa AES-GCM de 256 bits mediante Web Crypto, con una clave derivada mediante PBKDF2-SHA256, 600 000 iteraciones y sal aleatoria de 16 bytes. La contraseña no se guarda. Sin ella no podrás restaurar la copia cifrada.

En Almacenamiento → Espacio y recuperación puedes restaurar preferencias completas o elegir una carpeta o un proyecto de una copia anterior. Las imágenes personalizadas se guardan por referencia para reutilizarlas en las copias. El modo invitado no guarda visitas ni preferencias en la biblioteca. El navegador conserva sus propias reglas de historial y caché.

Las estadísticas diarias, semanales y mensuales y el CSV utilizan la actividad registrada desde la versión 4.2. El tiempo es una aproximación a los segundos de visibilidad dentro del visor. En pantalla dividida cuenta para los dos proyectos. No se rastrea el tiempo de las pestañas externas.

## Novedades de la 4.1

Los tres botones junto al contador abren filtros avanzados, selección múltiple y deshacer. Al organizar una carpeta, su orden manual es independiente del orden de la biblioteca. Haz clic derecho o mantén pulsada una tarjeta para ver las acciones. En el móvil, desliza en horizontal para cambiar de pestaña, junta o separa dos dedos para cambiar la densidad de la cuadrícula y mantén pulsado antes de arrastrar.

Las novedades se conservan hasta marcarlas como vistas. Los filtros combinan palabras, etiquetas, estado, favoritos, fecha y proyectos fijados. En Ajustes puedes personalizar el fondo, la visibilidad de datos, los atajos y los colores. El modo discreto oculta tarjetas marcadas como privadas en este navegador. No sustituye los permisos de acceso de cada sitio.

La primera carga migra las preferencias locales de la versión 4.0 a IndexedDB. Se conservan hasta seis copias de preferencias anteriores en el navegador, con sus notas, imágenes e historial. El panel Espacio y copias permite eliminarlas o restaurarlas. Renueva la caché sin borrar la configuración. Borrar los datos del sitio desde el navegador sí puede quitar también las copias. Para conservarlas fuera del navegador usa la exportación selectiva. La importación 4.1 reemplaza solo las secciones incluidas. También se admiten exportaciones completas de la 4.0.

La precarga opcional solicita al navegador hasta tres documentos de favoritos públicos y sus miniaturas. La biblioteca consulta datos recientes de otras pestañas antes de llamar a GitHub. Al detectar una versión nueva muestra un aviso para instalarla cuando quieras. Las preferencias solo se comparten entre pestañas del mismo perfil y origen.

## Biblioteca 4.0

El menú de tres puntos de cada tarjeta permite personalizar el nombre y la portada, añadir el proyecto a carpetas, ocultarlo, moverlo o comparar revisiones. En escritorio se puede arrastrar una tarjeta sobre otra de su mismo grupo de fijación. El control junto al selector de orden modifica el tamaño de las tarjetas. En móvil, abre el menú superior y Ajustes para activar dos columnas.

Las ediciones son locales. Ajustes permite recuperar proyectos ocultos y exportar o importar un JSON con las preferencias, las imágenes, el historial y las carpetas. No publiques ese archivo. La opción de renovar la caché conserva estas preferencias. El candado indica que el proyecto tiene su propio control de acceso. El modo de pantalla completa depende de que el navegador y el proyecto permitan incrustarlo. Siempre se ofrece abrirlo en otra pestaña.

La biblioteca conserva las tarjetas sin cambios al actualizarse y sincroniza los datos entre pestañas del mismo navegador. Las consultas automáticas reutilizan durante dos minutos una lista reciente. El botón de actualizar solicita datos nuevos si hay cuota disponible. Si se agota, se indica la hora de reanudación y se conserva el catálogo guardado.

Cuando una versión no está disponible, se indica la revisión de GitHub o la fecha. El selector de comparación utiliza hasta 20 revisiones. El resumen requiere acceso a la API. El enlace de diferencias abre GitHub directamente. El flujo programado ejecuta también `node scripts/history.mjs` con GitHub CLI y conserva fechas e identificadores públicos en `revisions.json`.

## Personalización

Edita `config.json` y conserva los nombres exactos de los repositorios.

- `exclude` oculta los repositorios indicados. Incluye aquí cualquier proyecto que no deba aparecer. La lista es pública. El acceso debe protegerse en cada proyecto.
- `show` muestra un proyecto aunque su descripción diga que es privado o pida iniciar sesión. No se captura: necesita `cover` manual, en `portadas/`.
- El carrusel permanece desactivado. La portada del propio índice es una ilustración local.
- `projects` permite asignar un título, una descripción, varias categorías, un icono de Font Awesome Solid y una portada opcional mediante `cover`. Para portadas manuales usa una ruta propia fuera de `covers/`.
- Las categorías admitidas son Juegos, 3D, Herramientas, Audio, Historias y Experimentos.

## Datos y privacidad

El navegador solicita los repositorios públicos con Pages a la API de GitHub. Si no responde, usa la última lista local o el catálogo incluido. Para los nuevos repositorios, las etiquetas se infieren del nombre y la descripción. Las páginas con descripciones que indican privacidad se omiten. La detección automática de accesos restringidos es orientativa. Añade los nombres a `exclude` antes de publicar páginas sensibles.

Los favoritos, los proyectos fijados, los cambios desde la visita anterior, las preferencias y el recuento de aperturas son locales a cada navegador. Los códigos QR se generan en el dispositivo. El modo sin conexión conserva la biblioteca y las imágenes consultadas tras activar el service worker. Cada proyecto externo gestiona su propia disponibilidad.

## Mantenimiento

El flujo de GitHub Actions «Revisar enlaces y portadas» se programa cada cuatro horas en el minuto 21 UTC y admite ejecución manual. Comprueba las respuestas HTTP, actualiza los metadatos de `catalog.json` y captura los proyectos nuevos o modificados con Chromium sin sesión. Un estado 200 solo confirma la respuesta del servidor. Revisa las capturas después de cambios importantes.

Para regenerar el catálogo localmente, instala Playwright 1.66.1 con npm y Chrome, y ejecuta `node scripts/catalog.mjs`. La variable RECAPTURE permite forzar la captura de un repositorio concreto. La carpeta `covers/` es automática.

Dependencias locales de la interfaz: Font Awesome Free (licencia en css/LICENSE.txt) y qrcode (QR-LICENSE.txt).
