# Spec — B10: marca de Forma

- **ID:** `spec-b10-marca` · **Fecha:** 2026-12-14 · **Autor:** agente (rama `feat/marca`)
- **Estado:** aprobada el 2026-12-14 («A, con lo recomendado»): D1 = A · Cuesta, D2 = a, D3 = a, D4 = a, D5 = a. En curso.

## 1. Objetivo
Una sola identidad (símbolo, logotipo, iconos, cabecera y vista previa al compartir) en la web y en la PWA.
iOS/Capacitor y el resto de marketing quedan fuera.

## 2. Inventario verificado (2026-12-14)

| Dónde | Qué hay hoy |
|---|---|
| `public/favicon.svg` | «F» blanca sobre degradado azul (`#3b82f6`→`#1d4ed8`), dibujada con `<text>` e Inter |
| `favicon-32x32`, `favicon-64x64`, `apple-touch-icon`, `pwa-192`, `pwa-512` | Otra marca: «F» de neón con anillos sobre fondo casi negro (a 32 px no se distingue) |
| Manifest (`vite.config.js`) | El mismo PNG de 512 sirve de `any` y `maskable`; `theme_color`/`background_color` `#06080f`, distinto de los tokens (`#000000` / `#f2f2f7`) |
| `landing/Header.jsx`, `landing/Sections.jsx` (pie) | Icono genérico `Activity` de lucide + «FORMA» en mayúsculas |
| `dashboard/Navbar.jsx` | Sin logo: el botón del menú es el avatar con «Forma» escrito y el nombre del usuario (corregido al implementar) |
| `index.html` | `og:title`/`description` sin `og:image`; `twitter:card` = `summary` |
| Producción | `/robots.txt` y `/og-image.png` responden 404 |
| Colores | `src/styles/tokens.css` («Neón profundo»): acción/CTL azul, ATL fucsia, TSB lima; Inter y JetBrains Mono |

En total hay tres marcas distintas (F azul, F de neón con anillos e icono de actividad).

## 3. Propuestas
Lámina: [`propuestas/lamina.png`](propuestas/lamina.png). Se regenera con `propuestas/generar.mjs`; cada
dirección tiene su carpeta (`a/`, `b/`, `c/`) con `simbolo.svg`, `favicon.svg`, favicon 16 y 32,
icono 512, maskable 512 y `og-1200x630.png`.

| | Símbolo | A favor | En contra |
|---|---|---|---|
| **A · Cuesta** | F con brazos en pendiente; brazo corto lima | La más legible a 16 px; un mismo cuadro azul vale en claro y oscuro; dice «Forma» sin explicación | Las F inclinadas son habituales en deporte |
| **B · Rebote** | Curva de carga y recuperación con punto lima | La más propia del producto (fitness, fatiga, forma) | No es una F y puede leerse como un visto (✓); en oscuro el cuadro necesita filete |
| **C · Bloques** | F de cuadros con los colores de deporte | Enlaza con el mapa de carga del Calendario y el triatlón | A 16 px pierde los bloques; una F modular de colores puede recordar a otras marcas de software |

No se ha hecho búsqueda en registros de marcas: son diseños propios, sin copiar ninguna conocida.

## 4. Requisitos (tras elegir)
- RF-1: un único símbolo en favicon (SVG y PNG), `apple-touch-icon`, iconos 192/512 y un **maskable propio**.
- RF-2: un componente de marca (símbolo + «Forma») usado por la portada, el pie, el acceso y la cabecera de la app.
- RF-3: los colores salen de tokens; en los ficheros estáticos de `public/` se repiten y un test los vigila.
- RF-4: la cabecera sigue midiendo `--nav-h` (60 px), sin desbordar a 320 px y con objetivos ≥ 44 px.
- RF-5: `og:image` 1200×630 con URL absoluta, `twitter:card=summary_large_image` y `robots.txt`.
- RF-6: el manifest y `theme-color` usan los colores de `--canvas`.

## 5. Criterios de aceptación
- [x] La pestaña, el icono instalado y las cabeceras muestran el mismo símbolo.
- [x] El favicon se reconoce a 16 px con el fichero que de verdad sirve el navegador.
- [x] `/robots.txt` y la `og:image` responden 200 en la build.
- [x] `npm run verify` en verde y capturas antes/después a 390 y 1440 px, en claro y oscuro.

## 6. Decisiones (cerradas)

| # | Decisión | Opciones | Elegido |
|---|---|---|---|
| D1 | Dirección | A / B / C | **A · Cuesta** |
| D2 | Logo en la cabecera de la app | (a) a la izquierda, el avatar pasa a la derecha, como en la lámina · (b) delante del avatar, sin moverlo | **(a)** |
| D3 | Cabecera en móvil (<640 px) | (a) solo símbolo · (b) símbolo y nombre | **(a)**: deja sitio a los botones de sincronizar |
| D4 | Frase de la `og:image` | (a) «Tu rendimiento deportivo, en un panel.» (ya es el `og:title`) · (b) otra | **(a)** |
| D5 | `robots.txt` | (a) permitir todo · (b) bloquear buscadores | **(a)**: la portada es pública; los datos van tras el acceso |

## 7. Pruebas
Unitarias: manifest, etiquetas de `index.html` y colores de los SVG estáticos. E2E: `layout`/`mobile`
(cabecera) y `landing`. Carril visual (`AGENTS.md` §8 bis).
