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
