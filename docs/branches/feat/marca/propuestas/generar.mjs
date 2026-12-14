// Genera las propuestas de marca (B10): SVG fuente, PNG de cada pieza y la lámina comparativa.
// Uso: node docs/branches/feat/marca/propuestas/generar.mjs
// (en un worktree sin node_modules: PW_FROM=<checkout con dependencias>/package.json)
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(process.env.PW_FROM || import.meta.url);
const { chromium } = require('@playwright/test');
const OUT = dirname(fileURLToPath(import.meta.url));

// Valores de src/styles/tokens.css
const C = {
  light: { canvas: '#f2f2f7', surface: '#ffffff', ink: '#0b0e14', ink3: '#4b5563', line: '#d9dee8', action: '#2457ff' },
  dark: { canvas: '#000000', surface: '#11151e', ink: '#f4f6fb', ink3: '#9aa3b1', line: '#232a38', action: '#4d8dff' },
  blue: '#2457ff', blueN: '#4d8dff', lime: '#c5f432', cyan: '#06b6d4', orange: '#ff7a3d', white: '#ffffff',
};

const svg = (body, size = 64, box = '0 0 64 64') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${box}">${body}</svg>`;
const around = (inner, s) => `<g transform="translate(32 32) scale(${s}) translate(-32 -32)">${inner}</g>`;

/* ---------- Símbolos (rejilla 64×64) ---------- */
const A = {
  id: 'a', name: 'A · Cuesta', bg: C.blue,
  idea: 'Una F cuyos brazos suben como una pendiente. Sólida, deportiva y legible a cualquier tamaño.',
  glyph: (on = C.white, accent = C.lime) =>
    `<g transform="translate(-1.5 -2)"><path fill="${on}" d="M17 22L50 13V24L28 30V52L17 55Z"/><path fill="${accent}" d="M28 34L45 29.4V39.4L28 44Z"/></g>`,
  small: 1.14,
  // 16 px: brazo corto separado 1 px del fuste para que no se fundan.
  hint16: `<rect width="16" height="16" rx="3" fill="${C.blue}"/><path fill="#fff" d="M3 4L13 2V5L7 6.2V13L3 14Z"/><path fill="${C.lime}" d="M8 8L12 7.2V10.2L8 11Z"/>`,
  word: 'font-weight:800;letter-spacing:-0.025em;transform:skewX(-9deg)',
  text: 'Forma',
};
const B = {
  id: 'b', name: 'B · Rebote', bg: '#11151e',
  idea: 'La curva del entrenamiento: cargas, bajas y vuelves más arriba. El punto lima es tu forma de hoy.',
  glyph: (on = C.blueN, accent = C.lime) =>
    `<g transform="translate(-0.5 1)"><path fill="none" stroke="${on}" stroke-width="9" stroke-linecap="round" d="M9 36C15 36 15 47 22 47C31 47 30 18 41 18"/><circle cx="55" cy="18" r="6" fill="${accent}"/></g>`,
  small: 1.08,
  hint16: `<rect width="16" height="16" rx="3" fill="#11151e"/><path fill="none" stroke="${C.blueN}" stroke-width="2.5" stroke-linecap="round" d="M2.5 9C4 9 4 12 5.5 12C8 12 7.5 5 10 5"/><circle cx="13.5" cy="5" r="1.75" fill="${C.lime}"/>`,
  word: 'font-weight:700;letter-spacing:-0.045em',
  text: 'Forma',
};
const cell = (col, row, fill) => `<rect x="${13.75 + col * 13}" y="${7.25 + row * 13}" width="10.5" height="10.5" rx="2.5" fill="${fill}"/>`;
const Cc = {
  id: 'c', name: 'C · Bloques', bg: '#11151e',
  idea: 'Una F hecha de sesiones, como el mapa de carga del Calendario. Azul bici, cian natación, naranja carrera.',
  glyph: (stem = C.blueN, swim = C.cyan, run = C.orange) =>
    [cell(0, 0, stem), cell(1, 0, swim), cell(2, 0, swim), cell(0, 1, stem), cell(0, 2, stem), cell(1, 2, run), cell(0, 3, stem)].join(''),
  small: 1.1,
  // Versión ajustada a píxel para 16 px: trazos de 3–4 px, sin huecos que se emborronen.
  hint16: `<rect width="16" height="16" rx="3" fill="#11151e"/><path fill="${C.blueN}" d="M3 1h4v14H3z"/><path fill="${C.cyan}" d="M8 1h6v4H8z"/><path fill="${C.orange}" d="M8 7h4v4H8z"/>`,
  word: 'font-weight:800;letter-spacing:0.14em',
  text: 'FORMA',
};
const DIRS = [A, B, Cc];

const tile = (d, size, rx = 14, s = 1) => svg(`<rect width="64" height="64" rx="${rx}" fill="${d.bg}"/>${around(d.glyph(), s)}`, size);
const favicon = (d, size) => (size === 16 && d.hint16 ? svg(d.hint16, 16, '0 0 16 16') : tile(d, size, 12, d.small));
const appIcon = (d, size) => tile(d, size, 0, 0.94);           // el sistema recorta las esquinas
const maskable = (d, size) => tile(d, size, 0, 0.76);          // todo dentro del círculo seguro del 80 %

// En oscuro, el cuadro oscuro de B y C coincide con la superficie: se le da un filete.
const edged = (d, h, ink) => (ink === C.dark.ink && d.id !== 'a'
  ? svg(`<rect x="1" y="1" width="62" height="62" rx="13" fill="#000" stroke="${C.dark.line}" stroke-width="2"/>${d.glyph()}`, h)
  : tile(d, h));
const lockup = (d, h, ink) =>
  `<span class="lockup" style="gap:${h * 0.34}px">${edged(d, h, ink)}<span style="font-size:${h * (d.id === 'c' ? 0.56 : 0.72)}px;color:${ink};display:inline-block;${d.word}">${d.text}</span></span>`;

/* ---------- Cabecera ---------- */
const ico = (p, c) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round">${p}</svg>`;
const icons = ['<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>', '<path d="M5 20v-8M12 20V5M19 20v-5"/>', '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', '<path d="M8 6h12M8 12h12M8 18h12M4 6h0M4 12h0M4 18h0"/>', '<path d="M3 12h4l3-7 4 14 3-7h4"/>'];
const header = (d, t) => `<div class="hdr" style="background:${t.surface};border-color:${t.line}">
  ${lockup(d, 30, t.ink)}
  <span class="tabs" style="border-color:${t.line}">${icons.map((p, i) => `<i style="${i ? '' : `background:${t.canvas}`}">${ico(p, i ? t.ink3 : t.ink)}</i>`).join('')}</span>
  <span class="right"><i class="btn" style="border-color:${t.line}">${ico('<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>', t.ink3)}</i><i class="av" style="background:${t.canvas};border-color:${t.line}">${ico('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>', t.ink3)}</i></span>
</div>`;
const mobileHeader = (d, t) => `<div class="hdr m" style="background:${t.surface};border-color:${t.line}">
  ${lockup(d, 30, t.ink)}
  <span class="right"><i class="btn" style="border-color:${t.line}">${ico('<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>', t.ink3)}</i><i class="av" style="background:${t.canvas};border-color:${t.line}">${ico('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>', t.ink3)}</i></span>
</div>`;

/* ---------- og:image 1200×630 ---------- */
const motif = {
  a: () => [0, 1, 2, 3].map((i) => `<path fill="${[C.blue, C.blue, C.blueN, C.lime][i]}" opacity="${[0.35, 0.65, 1, 1][i]}" d="M${700 + i * 125} ${630}V${430 - i * 100}L${795 + i * 125} ${404 - i * 100}V630Z"/>`).join(''),
  b: () => `<path fill="none" stroke="${C.blueN}" stroke-width="34" stroke-linecap="round" d="M-30 520C120 520 150 585 300 585C520 585 560 470 700 500C860 535 880 590 960 560C1050 525 1040 250 1100 170"/><circle cx="1135" cy="105" r="34" fill="${C.lime}"/>`,
  c: () => {
    const cols = [C.blueN, C.cyan, C.orange, C.blueN];
    let out = '';
    for (let x = 0; x < 6; x += 1) for (let y = 0; y < 8; y += 1) {
      const n = (x * 7 + y * 5 + x * y) % 9;
      const empty = n > x + 2;
      out += `<rect x="${808 + x * 66}" y="${54 + y * 66}" width="56" height="56" rx="10" fill="${empty ? '#11151e' : cols[(n + y) % 4]}" opacity="${empty ? 1 : 0.35 + x * 0.13}"/>`;
    }
    return out;
  },
};
const og = (d) => `<div class="og">
  <svg width="1200" height="630" viewBox="0 0 1200 630">${motif[d.id]()}</svg>
  <div class="og-txt">${lockup(d, 112, C.dark.ink)}<h1>Tu rendimiento deportivo,<br>en un panel.</h1><p>Triatlón · Ciclismo · Carrera</p></div>
</div>`;

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:Inter,system-ui,sans-serif;background:#f2f2f7;color:#0b0e14;-webkit-font-smoothing:antialiased}
i{font-style:normal}
svg{display:block;flex:none}
.lockup{display:inline-flex;align-items:center;white-space:nowrap;line-height:1}
.hdr{height:60px;border:1px solid;border-radius:12px;display:flex;align-items:center;justify-content:space-between;padding:0 14px}
.hdr.m{width:390px}
.tabs{display:flex;gap:2px;border:1px solid;border-radius:12px;padding:3px}
.tabs i{width:30px;height:28px;border-radius:8px;display:grid;place-items:center}
.right{display:flex;gap:8px}
.btn,.av{width:36px;height:36px;display:grid;place-items:center;border:1px solid;border-radius:8px}
.av{border-radius:50%}
.og{width:1200px;height:630px;background:#000;position:relative;overflow:hidden}
.og>svg{position:absolute;inset:0}
.og-txt{position:absolute;left:80px;top:100px}
.og h1{color:#f4f6fb;font-size:52px;line-height:1.15;letter-spacing:-0.025em;font-weight:700;margin-top:64px}
.og p{color:#9aa3b1;font-size:28px;margin-top:26px;font-weight:500}
`;

const page = (body, extra = '') => `<!doctype html><meta charset="utf-8"><style>${CSS}${extra}</style><body>${body}</body>`;

const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });

async function loadInter() {
  const n = await pg.evaluate(async () => (await Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(w + ' 20px Inter')))).flat().length);
  if (!n) throw new Error('Inter no se ha cargado');
}
async function shot(html, file, width, height, transparent = false) {
  await pg.setViewportSize({ width, height });
  await pg.setContent(page(html, transparent ? 'body{background:transparent}' : ''), { waitUntil: 'networkidle' });
  await loadInter();
  await pg.screenshot({ path: file, omitBackground: transparent });
}
const uri = (file) => `data:image/png;base64,${readFileSync(file).toString('base64')}`;

const png = {};
for (const d of DIRS) {
  const dir = join(OUT, d.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'simbolo.svg'), `${svg(d.glyph(), 512)}\n`);
  writeFileSync(join(dir, 'favicon.svg'), `${tile(d, 64, 12, d.small)}\n`);
  const f = (n) => join(dir, n);
  await shot(favicon(d, 16), f('favicon-16.png'), 16, 16, true);
  await shot(favicon(d, 32), f('favicon-32.png'), 32, 32, true);
  await shot(appIcon(d, 512), f('icono-512.png'), 512, 512);
  await shot(maskable(d, 512), f('icono-maskable-512.png'), 512, 512);
  await shot(og(d), f('og-1200x630.png'), 1200, 630);
  png[d.id] = Object.fromEntries(['favicon-16', 'favicon-32', 'icono-512', 'icono-maskable-512', 'og-1200x630'].map((n) => [n, uri(f(`${n}.png`))]));
}

const column = (d) => {
  const p = png[d.id];
  const tab = (t) => `<span class="tab" style="background:${t.surface};color:${t.ink}"><img src="${p['favicon-16']}" width="16" height="16">Forma<b>×</b></span>`;
  return `<section>
  <header><h2>${d.name}</h2><p>${d.idea}</p></header>
  <h3>Símbolo y logotipo</h3>
  <div class="row two">
    <div class="box" style="background:#fff">${lockup(d, 64, C.light.ink)}</div>
    <div class="box" style="background:#11151e">${lockup(d, 64, C.dark.ink)}</div>
  </div>
  <h3>Favicon: tamaño real y ampliado ×6</h3>
  <div class="row fav">
    <figure><img src="${p['favicon-16']}" width="16" height="16"><figcaption>16</figcaption></figure>
    <figure><img class="px" src="${p['favicon-16']}" width="96" height="96"><figcaption>16 ×6</figcaption></figure>
    <figure><img src="${p['favicon-32']}" width="32" height="32"><figcaption>32</figcaption></figure>
    <figure><img class="px" src="${p['favicon-32']}" width="96" height="96"><figcaption>32 ×3</figcaption></figure>
    <div class="tabsdemo"><div style="background:#d9dee8">${tab(C.light)}</div><div style="background:#000">${tab(C.dark)}</div></div>
  </div>
  <h3>Icono de app: instalado y maskable (círculo seguro)</h3>
  <div class="row apps">
    <figure><img src="${p['icono-512']}" width="150" height="150" style="border-radius:34px"><figcaption>512</figcaption></figure>
    <figure class="safe"><img src="${p['icono-maskable-512']}" width="150" height="150"><i></i><figcaption>maskable</figcaption></figure>
    <figure><img src="${p['icono-maskable-512']}" width="150" height="150" style="border-radius:50%"><figcaption>recorte circular</figcaption></figure>
  </div>
  <h3>Cabecera · escritorio</h3>
  ${header(d, C.light)}<div class="gap"></div>${header(d, C.dark)}
  <h3>Cabecera · móvil 390 px</h3>
  <div class="stack">${mobileHeader(d, C.light)}${mobileHeader(d, C.dark)}</div>
  <h3>og:image 1200 × 630</h3>
  <img src="${p['og-1200x630']}" width="560" height="294" style="border-radius:10px">
</section>`;
};

const BOARD_CSS = `
body{padding:40px;width:1900px}
.top h1{font-size:30px;letter-spacing:-0.02em}.top p{color:#4b5563;margin:6px 0 24px}
.cols{display:grid;grid-template-columns:repeat(3,592px);gap:22px;align-items:start}
section{background:#fff;border-radius:20px;padding:16px;border:1px solid #d9dee8}
section header{min-height:84px}h2{font-size:22px}section header p{font-size:14px;color:#4b5563;margin-top:6px;line-height:1.45}
h3{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#4b5563;margin:22px 0 8px}
.row{display:flex;gap:12px}.two>div{flex:1}
.box{height:130px;border:1px solid #d9dee8;border-radius:12px;display:grid;place-items:center}
figure{text-align:center}figcaption{font-size:11px;color:#4b5563;margin-top:6px}
figure img{display:block;margin:0 auto}.px{image-rendering:pixelated}
.fav{align-items:flex-end}.tabsdemo{margin-left:auto;display:grid;gap:8px}
.tabsdemo>div{padding:6px 10px 0;border-radius:8px}
.tab{display:flex;align-items:center;gap:8px;font-size:12px;padding:8px 12px;border-radius:8px 8px 0 0;width:150px}.tab b{margin-left:auto;font-weight:400;opacity:.5}
.apps{justify-content:space-between}
.safe{position:relative}.safe i{position:absolute;left:50%;top:15px;width:120px;height:120px;margin-left:-60px;border:1.5px dashed #fff;border-radius:50%}
.gap{height:8px}.stack{display:grid;gap:8px;justify-content:center}
`;
await pg.setViewportSize({ width: 1900, height: 1000 });
await pg.setContent(page(`<div class="top"><h1>Forma · tres direcciones de marca (B10)</h1><p>Paleta «Neón profundo» e Inter, sin cambios. Los favicon son PNG reales a 16 y 32 px; el de 16 usa una variante ajustada a píxel.</p></div><div class="cols">${DIRS.map(column).join('')}</div>`, BOARD_CSS), { waitUntil: 'networkidle' });
await loadInter();
await pg.screenshot({ path: join(OUT, 'lamina.png'), fullPage: true });
await browser.close();
console.log('OK', OUT);
