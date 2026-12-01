# Barra de estado de iOS sin difuminado

## 1. Identificación
- **ID:** `fix-barra-estado-ios`
- **Autor:** sesión PM
- **Fecha:** 2026-12-01
- **Estado:** en curso (aprobada el 2026-12-01)

## 2. Objetivo
Que en la app añadida a la pantalla de inicio del iPhone la barra de estado sea una franja lisa y la cabecera se lea sin difuminado.

## 3. Contexto
Tras `fix/landing-safe-area` (#214) la cabecera baja, pero la zona superior sigue difuminada en un iPhone 17 Pro.

El difuminado lo dibuja iOS (26 y 27) sobre las apps instaladas; no hay API web para quitarlo.
- Bug 317153 de WebKit, comentario 2: `black-translucent` está obsoleto, las apps de inicio no admiten dibujar bajo la barra de estado y se debe quitar la clave. <https://bugs.webkit.org/show_bug.cgi?id=317153>
- Etiquetas admitidas (documentación archivada de Apple): <https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariHTMLRef/Articles/MetaTags.html>
- Investigación de la comunidad, no oficial, probada en iOS 27: sin `black-translucent` y con una cabecera fija, a todo el ancho, opaca y sin `backdrop-filter`, la franja toma su color y no hay difuminado. <https://github.com/rexdotsh/ios-pwa-top-blur>

Hoy `index.html` usa `black-translucent` y `landing/Header.jsx` es translúcida (95 %) con desenfoque. La cabecera de la app (`.glass-nav`) ya es opaca.

## 4. Requisitos
- [ ] `index.html`: `apple-mobile-web-app-status-bar-style` pasa a `default`.
- [ ] La cabecera de la portada usa fondo opaco (`bg-surface-card`) sin `backdrop-blur`.
- [ ] Se conservan `viewport-fit=cover` y las zonas seguras de #214 (valen 0 cuando iOS reserva la franja).

## 5. Criterios de aceptación
- [ ] Simulador de iOS, app instalada, claro y oscuro: sin difuminado en portada y dentro de la app; la barra inferior sigue en su sitio.
- [ ] En navegador no cambia nada salvo el fondo opaco de la cabecera.
- [ ] Lint, tests, build y CI en verde.
- [ ] Comprobado por el usuario en su iPhone **borrando el icono y añadiéndolo de nuevo** (iOS guarda la etiqueta al instalar). Puede pedir iniciar sesión otra vez.

## 6. Diseño técnico
`index.html` y `src/components/landing/Header.jsx`. Sin cambios de datos, rutas ni dependencias.

## 7. Pruebas
Unitaria (etiqueta y clases de la cabecera) y revisión en Simulador y navegador.

## 8. Fuera de alcance y riesgos
- Contenido a sangre bajo la barra de estado: iOS no lo admite.
- Quien ya tenga el icono instalado debe volver a añadirlo.
- Pantallas sin cabecera fija (carga, correo confirmado) pueden conservar el difuminado sobre su fondo liso.
