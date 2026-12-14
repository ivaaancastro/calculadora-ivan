#!/usr/bin/env node
/**
 * Genera los ficheros de marca de `public/` (B10) a partir de `brandGeometry.js` y de los tokens.
 *
 *   node scripts/brand-assets.mjs
 *
 * Necesita Chromium de Playwright y red (la `og:image` usa Inter desde Google Fonts).
 * `brandAssets.test.js` falla si `favicon.svg` deja de coincidir con la geometría o los tokens.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import process from 'node:process';
import { chromium } from '@playwright/test';
import { MARK } from '../src/components/common/brandGeometry.js';
import { brandColors, faviconSvg, tileSvg } from './brand-svg.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url));
const C = brandColors(readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8'));

const og = () => `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&display=swap">
<style>
*{margin:0;padding:0}
body{width:1200px;height:630px;background:${C.canvas};font-family:Inter,sans-serif;position:relative;overflow:hidden;-webkit-font-smoothing:antialiased}
svg{display:block}
.motif{position:absolute;inset:0}
.txt{position:absolute;left:80px;top:100px}
.lockup{display:flex;align-items:center;gap:38px;line-height:1}
.lockup span{font-size:81px;font-weight:800;letter-spacing:-0.025em;transform:skewX(-9deg);color:${C.ink}}
h1{color:${C.ink};font-size:52px;line-height:1.15;letter-spacing:-0.025em;font-weight:700;margin-top:64px}
p{color:${C.ink3};font-size:28px;margin-top:26px;font-weight:500}
</style>
<svg class="motif" width="1200" height="630">${[[C.brand, 0.35], [C.brand, 0.65], [C.action, 1], [C.accent, 1]]
  .map(([fill, opacity], i) => `<path fill="${fill}" opacity="${opacity}" d="M${700 + i * 125} 630V${430 - i * 100}L${795 + i * 125} ${404 - i * 100}V630Z"/>`)
  .join('')}</svg>
<div class="txt"><div class="lockup">${tileSvg(C, MARK, { size: 112 })}<span>Forma</span></div>
<h1>Tu rendimiento deportivo,<br>en un panel.</h1><p>Triatlón · Ciclismo · Carrera</p></div>`;

const PNG = [
  // [fichero, lado, esquinas, escala del símbolo, transparente]
  ['favicon-32x32.png', 32, 12, 1.14, true],
  ['favicon-64x64.png', 64, 12, 1.14, true],
  // El sistema recorta las esquinas: fondo a sangre.
  ['apple-touch-icon.png', 180, 0, 0.94, false],
  ['pwa-192x192.png', 192, 0, 0.94, false],
  ['pwa-512x512.png', 512, 0, 0.94, false],
  // Maskable: todo el símbolo dentro del círculo seguro (80 %).
  ['pwa-maskable-512x512.png', 512, 0, 0.76, false],
];

const main = async () => {
  writeFileSync(`${PUBLIC}favicon.svg`, faviconSvg(C));
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const [file, size, rx, scale, transparent] of PNG) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>*{margin:0}body{background:transparent}svg{display:block}</style>${tileSvg(C, MARK, { size, rx, scale })}`);
    await page.screenshot({ path: PUBLIC + file, omitBackground: transparent });
  }
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(og(), { waitUntil: 'networkidle' });
  const loaded = await page.evaluate(async () => (await Promise.all([500, 700, 800].map((w) => document.fonts.load(`${w} 20px Inter`)))).flat().length);
  if (!loaded) throw new Error('Inter no se ha cargado: og-image.png no se ha generado');
  await page.screenshot({ path: `${PUBLIC}og-image.png` });
  await browser.close();
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
