import React, { useState, useMemo, useRef } from 'react';
import { Search, Calendar, Activity, ChevronRight } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { formatMinutes, formatNumber } from '../../utils/formatters';
import { sportOf, activityTypeLabel } from '../../utils/sport';
import { SportIcon } from '../common/SportIcon';
import { Button, Card, EmptyState, Input, Select } from '../ui';
import { useConfirmDeleteActivity } from '../../hooks/useConfirmDeleteActivity';
import { ConfirmDeleteActivityModal } from '../activity/ConfirmDeleteActivityModal';
import { ActivitiesSummary } from './history/ActivitiesSummary';
import { summarizeActivities, weeklyHours, groupByWeek, summarizeBySport } from '../../utils/activityGroups';
import { SportChips } from './history/SportChips';
import { SportBreakdown } from './history/SportBreakdown';
import { WeekHeader } from './history/WeekHeader';
import { RowMenu } from './history/RowMenu';

// Rejilla con panel lateral; sin varios deportes no hay panel y la lista queda centrada.
const Layout = ({ aside, children }) => (
    <div data-history="layout" className={`h-full max-w-[1440px] mx-auto ${aside ? 'xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-8' : ''}`}>{children}</div>
);

const ROW_H = 64;
const WEEK_H = 36;

/** Fecha corta de la fila; el año solo si difiere del de la actividad más reciente (determinista). */
const shortDate = (date, refYear) => {
    const d = new Date(date);
    const opts = { weekday: 'short', day: 'numeric', month: 'short' };
    if (d.getFullYear() !== refYear) opts.year = 'numeric';
    return d.toLocaleDateString('es-ES', opts);
};

const SPORT_TONE = {
    run: 'bg-sport-run text-on-action',
    bike: 'bg-sport-bike text-on-action',
    strength: 'bg-sport-strength text-on-action',
};

const SportTile = ({ type }) => (
    <div data-history="sport" className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${SPORT_TONE[sportOf(type)] || 'bg-fill-3 text-body-soft'}`}>
        <SportIcon type={type} size={19} strokeWidth={2.2} />
    </div>
);

export const HistoryList = React.memo(({ activities, onDelete, onSelectActivity }) => {
    const parentRef = useRef(null);
    const del = useConfirmDeleteActivity(onDelete);
    // ESTADOS DE LOS FILTROS INTERNOS
    const [searchTerm, setSearchTerm] = useState('');
    const [sportFilter, setSportFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');
    const presentSports = useMemo(() => new Set((activities || []).map((a) => sportOf(a.type))), [activities]);
    // Si se borra la última actividad del deporte filtrado, su chip desaparece: se vuelve a «Todo».
    if (sportFilter !== 'all' && !presentSports.has(sportFilter)) setSportFilter('all');
    // La rejilla sale del historial completo: filtrar o buscar no cambia el ancho.
    const withAside = presentSports.size > 1;

    // MOTOR DE FILTRADO
    const filteredActivities = useMemo(() => {
        if (!activities) return [];

        let filtered = [...activities].sort((a, b) => new Date(b.date) - new Date(a.date)); // Orden cronológico (más nuevo primero)

        // 1. Filtro de Búsqueda (Texto)
        if (searchTerm) {
            const lowerTerm = searchTerm.toLowerCase();
            filtered = filtered.filter(act =>
                (act.name && act.name.toLowerCase().includes(lowerTerm)) ||
                (act.type && act.type.toLowerCase().includes(lowerTerm))
            );
        }

        // 2. Filtro de Deporte
        if (sportFilter !== 'all') {
            filtered = filtered.filter((act) => sportOf(act.type) === sportFilter);
        }

        // 3. Filtro de Fecha
        if (dateFilter !== 'all') {
            const limitDate = new Date();
            if (dateFilter === '7d') limitDate.setDate(limitDate.getDate() - 7);
            else if (dateFilter === '30d') limitDate.setDate(limitDate.getDate() - 30);
            else if (dateFilter === '90d') limitDate.setDate(limitDate.getDate() - 90);
            else if (dateFilter === '1y') limitDate.setFullYear(limitDate.getFullYear() - 1);

            filtered = filtered.filter(act => new Date(act.date) >= limitDate);
        }

        return filtered;
    }, [activities, searchTerm, sportFilter, dateFilter]);

    const summary = useMemo(
        () => ({ totals: summarizeActivities(filteredActivities), weekly: weeklyHours(filteredActivities) }),
        [filteredActivities],
    );

    const sports = useMemo(() => summarizeBySport(filteredActivities), [filteredActivities]);
    const hasFilters = searchTerm !== '' || sportFilter !== 'all' || dateFilter !== 'all';
    const clearFilters = () => { setSearchTerm(''); setSportFilter('all'); setDateFilter('all'); };

    // Lista plana: se intercalan cabeceras de semana (36 px) entre filas (64 px).
    const refYear = filteredActivities[0] ? new Date(filteredActivities[0].date).getFullYear() : 0;
    const flat = useMemo(() => {
        return groupByWeek(filteredActivities).flatMap((g) => [
            { kind: 'week', group: g },
            ...g.items.map((act) => ({ kind: 'row', act })),
        ]);
    }, [filteredActivities]);
    const sizes = useMemo(() => flat.map((f) => (f.kind === 'week' ? WEEK_H : ROW_H)), [flat]);
    // Suma acumulada en O(n) (BUG-5): antes se recalculaba el prefijo de cada fila.
    const starts = useMemo(() => {
        let acc = 0;
        return sizes.map((h) => {
            const start = acc;
            acc += h;
            return start;
        });
    }, [sizes]);
    const totalH = sizes.reduce((a, b) => a + b, 0);
    const maxTss = useMemo(() => Math.max(1, ...filteredActivities.map((a) => Number(a.tss) || 0)), [filteredActivities]);

    // eslint-disable-next-line react-hooks/incompatible-library
    const rowVirtualizer = useVirtualizer({
        count: flat.length,
        getScrollElement: () => parentRef.current,
        estimateSize: (i) => sizes[i] ?? ROW_H,
        overscan: 6,
        initialRect: { width: 800, height: 800 },
    });

    const virtualItems = rowVirtualizer.getVirtualItems();
    const itemsToRender = virtualItems.length > 0
        ? virtualItems.map(v => ({ index: v.index, start: v.start, isVirtual: true, item: flat[v.index] }))
        : flat.map((item, index) => ({ index, start: starts[index], isVirtual: false, item }));

    return (
        <>
        <Layout aside={withAside}>
        <Card data-history="root" className={`flex flex-col h-full overflow-hidden max-w-[1100px] mx-auto ${withAside ? 'xl:max-w-none xl:mx-0' : ''}`}>

            <ActivitiesSummary totals={summary.totals} sports={sports} weekly={summary.weekly} aside={withAside} />

            {/* BARRA DE FILTROS ESTILO APPLE */}
            <div data-history="filters" className="p-3 sm:p-4 border-b border-line bg-sunken flex flex-col flex-wrap sm:flex-row gap-2.5 sm:gap-3 max-sm:grid max-sm:grid-cols-2 max-sm:gap-2 max-sm:[&_input]:min-h-[44px] max-sm:[&_select]:min-h-[44px]">

                {/* Buscador de Texto estilo iOS */}
                <div data-history="search" className="relative flex-1 max-sm:col-span-full">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                    <Input
                        variant="search"
                        type="text"
                        placeholder="Buscar por título..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2"
                    />
                </div>

                <div data-history="chips-row" className="col-span-full min-w-0 sm:order-last sm:basis-full"><SportChips value={sportFilter} onChange={setSportFilter} sports={presentSports} /></div>

                {/* Selector de Fecha */}
                <div className="max-sm:col-span-full sm:w-44 relative">
                    <Calendar size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4 pointer-events-none" />
                    <Select
                        variant="search"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="w-full pl-9 pr-3 py-2"
                    >
                        <option value="all">Todo el Historial</option>
                        <option value="7d">Últimos 7 Días</option>
                        <option value="30d">Últimos 30 Días</option>
                        <option value="90d">Últimos 90 Días</option>
                        <option value="1y">Último Año</option>
                    </Select>
                </div>
            </div>

            {/* LISTA DE ACTIVIDADES VIRTUALIZADA */}
            <div ref={parentRef} className="flex-1 overflow-y-auto custom-scrollbar">
                {filteredActivities.length > 0 ? (
                    <div
                        className="w-full relative"
                        style={{ height: `${Math.max(rowVirtualizer.getTotalSize(), totalH)}px` }}
                    >
                        {itemsToRender.map((virtualRow) => {
                            const { item } = virtualRow;
                            if (!item) return null;
                            if (item.kind === 'week') {
                                return (
                                    <div
                                        key={`w-${item.group.key}`}
                                        data-index={virtualRow.index}
                                        ref={virtualRow.isVirtual ? rowVirtualizer.measureElement : undefined}
                                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: WEEK_H, transform: `translateY(${virtualRow.start}px)` }}
                                    >
                                        <WeekHeader group={item.group} refYear={refYear} />
                                    </div>
                                );
                            }
                            const act = item.act;
                            return (
                                <div
                                    key={act.id}
                                    data-index={virtualRow.index}
                                    ref={virtualRow.isVirtual ? rowVirtualizer.measureElement : undefined}
                                    onClick={() => onSelectActivity && onSelectActivity(act)}
                                    // A11Y-4: la fila se abre también con Enter o Espacio.
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Abrir ${act.name || activityTypeLabel(act.type)}, ${shortDate(act.date, refYear)}`}
                                    onKeyDown={(e) => {
                                        if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                                        e.preventDefault();
                                        if (onSelectActivity) onSelectActivity(act);
                                    }}
                                    style={{
                                        position: 'absolute',
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        transform: `translateY(${virtualRow.start}px)`,
                                    }}
                                    data-history="row"
                                    className="group flex items-center min-h-[64px] pl-4 pr-2 py-2 hover:bg-sunken active:bg-sunken border-b border-line-faint box-border transition-colors cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-action-bright"
                                >
                                    {/* Icono en squircle estilo Apple */}
                                    <div className="mr-3 shrink-0">
                                        <SportTile type={act.type} />
                                    </div>

                                    <div className="flex-1 min-w-0 mr-2 sm:mr-4">
                                        <h4 className="text-[14px] tracking-[-0.01em] font-semibold text-ink truncate mb-0.5" title={act.name}>{act.name}</h4>
                                        <div className="flex items-center gap-1.5 text-[12px] text-ink-3">
                                            <span>{shortDate(act.date, refYear)}</span>
                                            <span aria-hidden="true">·</span>
                                            <span>{activityTypeLabel(act.type)}</span>
                                        </div>
                                    </div>

                                    {/* Compact Mobile Metrics (< md) */}
                                    <div className="flex md:hidden flex-col items-end shrink-0 text-right">
                                        <span className="text-[14px] font-semibold text-ink tabular-nums whitespace-nowrap">
                                            {formatMinutes(act.duration)}
                                        </span>
                                        <span className="text-[12px] text-ink-4 tabular-nums">
                                            {act.distance > 0 
                                                ? `${formatNumber(act.distance / 1000, 1)} km` 
                                                : (act.tss > 0 ? `Carga ${Math.round(act.tss)}` : '')}
                                        </span>
                                    </div>

                                    {/* Cifras (>= md): columnas de ancho fijo, alineadas a la derecha y tabulares. */}
                                    <div data-history="figures" className="hidden md:grid grid-cols-[72px_80px_88px_72px] items-center gap-x-4 mr-3 text-right tabular-nums">
                                        <span className="text-[14px] font-semibold text-ink whitespace-nowrap">{formatMinutes(act.duration)}</span>
                                        <span className="text-[14px] font-medium text-ink-2-soft">
                                            {act.distance > 0 && <>{formatNumber(act.distance / 1000, 1)}<span className="ml-0.5 text-[12px] font-normal text-ink-4">km</span></>}
                                        </span>
                                        <span className="text-[14px] font-medium text-ink-2-soft">
                                            {act.calories > 0 && <>{Math.round(act.calories)}<span className="ml-0.5 text-[12px] font-normal text-ink-4">kcal</span></>}
                                        </span>
                                        <span className="flex flex-col items-end">
                                            {act.tss > 0 && (
                                                <>
                                                    <span className="text-[14px] font-semibold text-ink whitespace-nowrap"><span className="mr-1 text-[12px] font-normal text-ink-4">Carga</span>{Math.round(act.tss)}</span>
                                                    <span data-history="tss-bar" aria-hidden="true" className="mt-1 h-[3px] w-12 rounded-full bg-fill-3 overflow-hidden">
                                                        <span className="block h-full rounded-full bg-warning" style={{ width: `${Math.max(6, Math.round((act.tss / maxTss) * 100))}%` }} />
                                                    </span>
                                                </>
                                            )}
                                        </span>
                                    </div>

                                    {/* Más acciones (borrar) y chevron */}
                                    <div className="shrink-0 flex items-center">
                                        {onDelete && <RowMenu name={act.name || activityTypeLabel(act.type)} onDelete={() => del.request(act)} />}
                                        <ChevronRight size={16} aria-hidden="true" className="text-faint group-hover:text-action-bright transition-colors" />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState data-history="empty" surface className="h-full" icon={Activity} title="No hay resultados" description="Prueba a cambiar los filtros de búsqueda.">
                        {hasFilters && <Button variant="secondary" onClick={clearFilters}>Quitar filtros</Button>}
                    </EmptyState>
                )}
            </div>
        </Card>
        {withAside && <SportBreakdown rows={sports} />}
        </Layout>
        <ConfirmDeleteActivityModal activity={del.pending} busy={del.busy} onConfirm={del.confirm} onCancel={del.cancel} />
        </>
    );
});