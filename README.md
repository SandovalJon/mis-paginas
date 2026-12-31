# Mis páginas · 3.0

[Biblioteca de SandovalJon](https://sandovaljon.github.io/mis-paginas/)

Sitio estático para GitHub Pages. Para probarlo desde la raíz del repositorio ejecuta `python -m http.server 8080` y abre http://localhost:8080/. La carga de los archivos JSON requiere HTTP.

## Personalización

Edita `config.json` y conserva los nombres exactos de los repositorios.

- `exclude` oculta los repositorios indicados. Incluye aquí cualquier proyecto que no deba aparecer. La lista es pública. El acceso debe protegerse en cada proyecto.
- `show` muestra un proyecto aunque su descripción diga que es privado o pida iniciar sesión. No se captura: necesita `cover` manual, en `portadas/`.
- `featured` define el orden del carrusel.
- `projects` permite asignar un título, una descripción, varias categorías, un icono de Font Awesome Solid y una portada opcional mediante `cover`. Para portadas manuales usa una ruta propia fuera de `covers/`.
- Las categorías admitidas son Juegos, 3D, Herramientas, Audio, Historias y Experimentos.

## Datos y privacidad

El navegador solicita los repositorios públicos con Pages a la API de GitHub. Si no responde, usa la última lista local o el catálogo incluido. Para los nuevos repositorios, las etiquetas se infieren del nombre y la descripción. Las páginas con descripciones que indican privacidad se omiten. La detección automática de accesos restringidos es orientativa. Añade los nombres a `exclude` antes de publicar páginas sensibles.

Los favoritos, los proyectos fijados, los cambios desde la visita anterior, las preferencias y el recuento de aperturas son locales a cada navegador. Los códigos QR se generan en el dispositivo. El modo sin conexión conserva la biblioteca y las imágenes consultadas tras activar el service worker. Cada proyecto externo gestiona su propia disponibilidad.

## Mantenimiento

El flujo de GitHub Actions «Revisar enlaces y portadas» se programa a diario a las 06:21 UTC y admite ejecución manual. Comprueba las respuestas HTTP, actualiza los metadatos de `catalog.json` y captura los proyectos nuevos o modificados con Chromium sin sesión. Un estado 200 solo confirma la respuesta del servidor. Revisa las capturas después de cambios importantes.

Para regenerar el catálogo localmente, instala Playwright 1.66.1 con npm y Chrome, y ejecuta `node scripts/catalog.mjs`. La variable RECAPTURE permite forzar la captura de un repositorio concreto. La carpeta `covers/` es automática.

Dependencias locales de la interfaz: Font Awesome Free (licencia en css/LICENSE.txt) y qrcode (QR-LICENSE.txt).
