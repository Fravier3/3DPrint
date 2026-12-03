# 3DPrint

PWA instalable en Android, iOS y escritorio. Descubre diseños publicados por sus creadores, guarda favoritos en el navegador y abre los archivos originales. El visor solo muestra la pieza seleccionada; no sustituye Bambu Studio ni confirma compatibilidad física.

```sh
npm ci
npm test
npm run dev
npm run build
```

GitHub Pages publica solo `dist`, bajo `/3DPrint/`, con la fuente **GitHub Actions**. La app usa una clave publicable con acceso de solo lectura al catálogo en Supabase y recurre a la colección incluida si no hay conexión. La migración se limita a la tabla `public.print3d_catalog`; no requiere crear un proyecto de Supabase. Los favoritos son locales, no hay cuentas de la app y no se almacenan modelos de terceros. El mantenimiento semanal revisa fuentes y actualiza esa tabla mediante un canal autenticado fuera del navegador.

En un teléfono, los perfiles compatibles se abren en su ficha original de MakerWorld para continuar en Handy. Para repos externos, descarga el modelo e impórtalo en Bambu Studio con el perfil de tu impresora.

## Descargas para Bambu

Cada entrada de `public/catalog.json` y `public.print3d_catalog` requiere `download`, con `format` (`STL`, `3MF` o `STL/3MF`), `url` y `method`:

| Método | Destino |
| --- | --- |
| `file` | Archivo original STL o 3MF en raw.githubusercontent.com. |
| `archive` | ZIP oficial de GitHub que contiene las piezas imprimibles del proyecto. |
| `files` | Sección de archivos del modelo en Printables o Thingiverse, ficha del modelo en MakerWorld o Makeronline, o release del autor en GitHub. |
| `generator` | Generador Gridfinity vinculado a ese proyecto, con exportación STL. |

Antes de añadir una ficha, abre el destino y verifica que el autor ofrece el formato indicado. Para un proyecto por piezas, incluye el paquete completo o la sección con todos los archivos. `model` es opcional y se usa para la vista previa de una pieza. El catálogo no muestra entradas sin un destino de descarga reconocido.

Bambu Studio importa STL y 3MF. Los ZIP se descomprimen primero. Para usar Bambu Handy, abre el modelo de MakerWorld y elige un perfil que ofrezca compatibilidad con tu impresora.
