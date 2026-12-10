import { describe, it, expect } from 'vitest';
import { formatRelativeTime } from '../../utils/dates';
import { nextQuarterHour, stravaSyncView } from '../../utils/stravaState';

const NOW = new Date('2026-12-09T10:07:00Z').getTime();
const ago = (ms) => new Date(NOW - ms).toISOString();

describe('formatRelativeTime', () => {
  it('sin fecha o inválida → vacío', () => {
    expect(formatRelativeTime(null, NOW)).toBe('');
    expect(formatRelativeTime('nope', NOW)).toBe('');
  });
  it('minutos, horas y días', () => {
    expect(formatRelativeTime(ago(20000), NOW)).toBe('hace un momento');
    expect(formatRelativeTime(ago(12 * 60000), NOW)).toBe('hace 12 min');
    expect(formatRelativeTime(ago(3 * 3600000), NOW)).toBe('hace 3 h');
    expect(formatRelativeTime(ago(2 * 86400000), NOW)).toBe('hace 2 d');
  });
  it('una fecha futura no da negativos', () => {
    expect(formatRelativeTime(new Date(NOW + 5 * 60000).toISOString(), NOW)).toBe('hace un momento');
  });
  it('más de una semana → fecha corta con año', () => {
    expect(formatRelativeTime(ago(20 * 86400000), NOW)).toMatch(/2026/);
  });
});

describe('nextQuarterHour', () => {
  it('apunta al siguiente :00/:15/:30/:45', () => {
    expect(new Date(nextQuarterHour(NOW)).toISOString()).toBe('2026-12-09T10:15:00.000Z');
    expect(new Date(nextQuarterHour(Date.parse('2026-12-09T10:15:00Z'))).toISOString()).toBe('2026-12-09T10:30:00.000Z');
  });
});

describe('stravaSyncView', () => {
  it('al día: sincronizado hace poco', () => {
    const v = stravaSyncView({ status: 'active', lastSyncAt: ago(12 * 60000), now: NOW });
    expect(v).toMatchObject({ kind: 'ok', badge: 'Al día', canSync: true, text: 'Última sincronización hace 12 min' });
  });
  it('sin sincronizar nunca', () => {
    expect(stravaSyncView({ status: 'active', lastSyncAt: null, now: NOW })).toMatchObject({ badge: null, text: 'Aún sin sincronizar', canSync: true });
  });
  it('antigua: sin insignia', () => {
    expect(stravaSyncView({ status: 'active', lastSyncAt: ago(3 * 86400000), now: NOW }).badge).toBeNull();
  });
  it('Strava pide esperar bloquea el botón hasta la hora', () => {
    const v = stravaSyncView({ status: 'active', lastSyncAt: ago(60000), waitUntil: nextQuarterHour(NOW), now: NOW });
    expect(v.kind).toBe('wait');
    expect(v.canSync).toBe(false);
    expect(v.text).toMatch(/^Strava pide esperar; vuelve a las \d{2}:\d{2}$/);
  });
  it('la espera ya vencida no bloquea', () => {
    expect(stravaSyncView({ status: 'active', lastSyncAt: null, waitUntil: NOW - 1, now: NOW }).kind).toBe('ok');
  });
  it('reconexión tiene prioridad', () => {
    const v = stravaSyncView({ status: 'reauth_required', lastSyncAt: null, waitUntil: NOW + 1000, now: NOW });
    expect(v).toMatchObject({ kind: 'reconnect', canSync: false, text: 'Hay que volver a conectar Strava' });
  });
});
