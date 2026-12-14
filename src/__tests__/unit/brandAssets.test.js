import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { brandColors, faviconSvg } from '../../../scripts/brand-svg.mjs';

const read = (p) => readFileSync(`${process.cwd()}/${p}`, 'utf8');
const html = read('index.html');
const config = read('vite.config.js');
const colors = brandColors(read('src/styles/tokens.css'));

/** Ancho y alto de un PNG (cabecera IHDR). */
const pngSize = (file) => {
    const b = readFileSync(`${process.cwd()}/public/${file}`);
    return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

describe('marca: ficheros de public/', () => {
    it('favicon.svg sale de la geometría y los tokens (node scripts/brand-assets.mjs)', () => {
        expect(read('public/favicon.svg')).toBe(faviconSvg(colors));
    });

    it.each([
        ['favicon-32x32.png', 32, 32],
        ['favicon-64x64.png', 64, 64],
        ['apple-touch-icon.png', 180, 180],
        ['pwa-192x192.png', 192, 192],
        ['pwa-512x512.png', 512, 512],
        ['pwa-maskable-512x512.png', 512, 512],
        ['og-image.png', 1200, 630],
    ])('%s mide %i × %i', (file, width, height) => {
        expect(pngSize(file)).toEqual([width, height]);
    });

    it('el manifest usa un maskable propio y el --canvas oscuro', () => {
        expect(config).toMatch(/src: 'pwa-maskable-512x512\.png',\s*sizes: '512x512',\s*type: 'image\/png',\s*purpose: 'maskable'/);
        expect(config).toContain(`theme_color: '${colors.canvas}'`);
        expect(config).toContain(`background_color: '${colors.canvas}'`);
    });

    it('la vista previa al compartir apunta a una imagen absoluta que existe', () => {
        const url = html.match(/property="og:image" content="([^"]+)"/)[1];
        expect(url).toMatch(/^https:\/\//);
        expect(existsSync(`${process.cwd()}/public/${url.split('/').pop()}`)).toBe(true);
        expect(html).toContain('name="twitter:card" content="summary_large_image"');
    });

    it('robots.txt permite todo', () => {
        expect(read('public/robots.txt')).toBe('User-agent: *\nAllow: /\n');
    });
});
