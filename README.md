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

Los diseños nuevos de `public/catalog.json` y `public.print3d_catalog` requieren `download` con `format` (`STL`, `3MF` o `STL/3MF`) y uno de estos métodos:

| Método | Datos requeridos |
| --- | --- |
| `file` | `url` directa al archivo STL o 3MF en raw.githubusercontent.com o files.printables.com. |
| `archive` | `url` directa al ZIP del autor en GitHub que contiene las piezas imprimibles. El catálogo incluido también admite el ZIP Gridfinity de la app. |
| `bundle` | `files`, una lista de 2 a 50 enlaces directos STL o 3MF. El navegador descarga las piezas y las reúne en un ZIP. |

Comprueba que cada enlace devuelve el archivo y que las piezas incluidas forman una variante completa. Un enlace a una ficha de otro sitio no califica como descarga. Las referencias anteriores, marcadas con `reference: true` en el catálogo incluido, siguen accesibles con el botón de su plataforma. `model` es opcional y se usa para la vista previa.

Bambu Studio importa STL y 3MF. Los ZIP se descomprimen primero. Para usar Bambu Handy, abre el modelo de MakerWorld y elige un perfil compatible con tu impresora.
