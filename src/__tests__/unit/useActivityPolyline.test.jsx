/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

const { single, select, from } = vi.hoisted(() => {
    const single = vi.fn();
    const eq = vi.fn(() => ({ single }));
    const select = vi.fn(() => ({ eq }));
    return { single, select, from: vi.fn(() => ({ select })) };
});
vi.mock('../../supabase', () => ({ supabase: { from } }));

import { useActivityPolyline, clearPolylineCache } from '../../components/activity/detail/useActivityPolyline';

describe('useActivityPolyline (P5 de B8a)', () => {
    beforeEach(() => { vi.clearAllMocks(); clearPolylineCache(); });

    it('no pide nada si la fila ya trae la polilínea (incluso vacía)', () => {
        const { result } = renderHook(() => useActivityPolyline({ id: 'a1', map_polyline: 'abc' }));
        expect(result.current).toBe('abc');
        renderHook(() => useActivityPolyline({ id: 'a2', map_polyline: '' }));
        expect(from).not.toHaveBeenCalled();
    });

    it('pide solo map_polyline de esa actividad si la fila no lo trae, y lo recuerda', async () => {
        single.mockResolvedValue({ data: { map_polyline: 'xyz' }, error: null });
        const { result } = renderHook(() => useActivityPolyline({ id: 'a1' }));
        expect(result.current).toBeUndefined();
        await waitFor(() => expect(result.current).toBe('xyz'));
        expect(select).toHaveBeenCalledWith('map_polyline');
        const again = renderHook(() => useActivityPolyline({ id: 'a1' }));
        expect(again.result.current).toBe('xyz');
        expect(from).toHaveBeenCalledTimes(1);
    });

    it('un fallo equivale a «sin polilínea»', async () => {
        single.mockResolvedValue({ data: null, error: { message: 'x' } });
        const { result } = renderHook(() => useActivityPolyline({ id: 'a3' }));
        await waitFor(() => expect(result.current).toBe(''));
    });
});
