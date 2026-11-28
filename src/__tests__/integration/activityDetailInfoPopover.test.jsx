/** @vitest-environment jsdom */

import { describe, it, expect, afterEach } from 'vitest';
import { render, fireEvent, screen, cleanup } from '@testing-library/react';
import { DetailHero } from '../../components/activity/detail/DetailHero.jsx';

const activity = { id: 'a1', name: 'Salida larga', type: 'Ride' };
const metrics = [
  { id: 'distance', metricId: 'distance', label: 'Distancia', value: '67,46', unit: 'km' },
  { id: 'tss', metricId: 'tss', label: 'Carga', value: '120', unit: 'TSS' },
];

describe('integration/activityDetailInfoPopover', () => {
  afterEach(cleanup);

  it('pulsar una cifra del héroe explica qué es', () => {
    render(<DetailHero activity={activity} dateStr="hoy" metrics={metrics} themeColor="currentColor" />);
    const trigger = screen.getByRole('button', { name: 'Carga: 120 TSS. Más información' });
    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Carga (TSS)' });
    expect(dialog.textContent).toContain('La Carga de Entrenamiento');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });
});
