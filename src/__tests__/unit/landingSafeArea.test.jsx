import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Header } from '../../components/landing/Header.jsx';
import { modalRecipe } from '../../components/ui/modalClasses.js';

const source = (p) => readFileSync(fileURLToPath(new URL(`../../components/${p}`, import.meta.url)), 'utf8');

// fix/landing-safe-area: con `viewport-fit=cover` la portada llega bajo la barra de estado del iPhone.
describe('portada y zona segura', () => {
  it('la cabecera suma la zona segura superior sin cambiar el alto del contenido', () => {
    const html = renderToStaticMarkup(<Header onOpenAuth={vi.fn()} onFeatures={vi.fn()} />);
    expect(html).toMatch(/<nav class="[^"]*pt-\[env\(safe-area-inset-top,0px\)\]/);
    expect(html).toContain('h-[var(--nav-h)]');
  });

  it.each(['landing/Hero.jsx', 'landing/Features.jsx', 'pages/LandingPage.jsx'])('%s mide desde el alto total de la cabecera', (file) => {
    expect(source(file)).toContain('var(--nav-h-total)');
    expect(source(file)).not.toContain('var(--nav-h)');
  });

  it('el diálogo de acceso no crece bajo la barra de estado', () => {
    expect(modalRecipe('auth').panel).toContain('max-h-[calc(100dvh-env(safe-area-inset-top,0px))]');
  });
});
