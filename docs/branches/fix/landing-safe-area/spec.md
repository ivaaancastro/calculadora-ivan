# La cabecera de la landing respeta la zona segura del iPhone

## 1. Identificación
- **ID:** `fix-landing-safe-area`
- **Autor:** sesión PM
- **Fecha:** 2026-12-01
- **Estado:** en curso (aprobada el 2026-12-01)

## 2. Objetivo
Que en un iPhone la cabecera de la portada quede debajo de la barra de estado y sus botones se puedan ver y pulsar.

## 3. Contexto
Detectado al probar el PR #213 en un iPhone 17 Pro: la hora y la batería tapan el logo, «Iniciar Sesión» y «Empezar».

La app declara `viewport-fit=cover` y `black-translucent` (`index.html`), así que como app de pantalla de inicio el contenido llega hasta el borde superior. `Navbar.jsx` (con sesión) compensa `env(safe-area-inset-top)`; `landing/Header.jsx` no. El mismo código está en `main`: no lo introduce esta release.

## 4. Requisitos
- [ ] La cabecera de la portada añade la zona segura superior; su fondo cubre la barra de estado y el contenido mantiene `--nav-h`.
- [ ] El inicio del `Hero`, el salto a «Funciones» y el enlace «Saltar al contenido» usan `--nav-h-total`.
- [ ] El diálogo de acceso no crece bajo la barra de estado.
- [ ] Sin zona segura (escritorio, Android sin muesca) nada cambia.

## 5. Criterios de aceptación
- [ ] Con 62 px de zona segura simulada, ningún texto ni botón queda por encima de ese límite.
- [ ] A 1440 y 390 px sin zona segura, las capturas coinciden con las actuales.
- [ ] Lint, tests, build y CI en verde.
- [ ] Comprobado por el usuario en su iPhone con la vista previa.

## 6. Diseño técnico
- `src/components/landing/Header.jsx`: `pt-[env(safe-area-inset-top,0px)]` en `nav`.
- `src/components/landing/Hero.jsx`, `Features.jsx`, `pages/LandingPage.jsx`: `--nav-h` → `--nav-h-total`.
- `src/components/ui/modalClasses.js` (variante `auth`): `max-h` descontando la zona segura superior.
- Sin cambios de datos, rutas ni dependencias.

## 7. Pruebas
- Unitaria: la cabecera, el hero, el ancla y el enlace usan la zona segura; actualizar `uiModal.test.jsx`.
- Navegador: zona segura simulada en Chromium (CDP) y sin ella.

## 8. Fuera de alcance
Márgenes laterales en horizontal, rediseño de la portada y cambiar el estilo de la barra de estado.
