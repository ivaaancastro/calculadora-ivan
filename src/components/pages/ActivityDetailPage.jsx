import React, { useState, useMemo, useEffect } from 'react';
import { useActivityMetrics } from '../../hooks/useActivityMetrics';
import { useChartTheme } from '../charts/useChartTheme';
import { useActivityStreams } from '../activity/detail/useActivityStreams';
import { useActivityPolyline } from '../activity/detail/useActivityPolyline';
import { getSpeedOrPace, getSportTheme } from '../activity/detail/detailUtils';
import { CursorContext, ZoomContext, createCursorStore } from '../activity/detail/cursorStore';
import { InteractiveMap } from '../activity/ActivityMap';
import { useConfirmDeleteActivity } from '../../hooks/useConfirmDeleteActivity';
import { ConfirmDeleteActivityModal } from '../activity/ConfirmDeleteActivityModal';
import { DetailHeader } from '../activity/detail/DetailHeader';
import { DetailHero } from '../activity/detail/DetailHero';
import { Skeleton } from '../ui';
import { ChartSkeleton } from '../charts/ChartSkeleton';
import { ActivityCharts } from '../activity/detail/ActivityCharts';
import { routeOf } from '../activity/detail/chartSeries';
import { AnalysisSidebar } from '../activity/detail/AnalysisSidebar';
import { MapTab } from '../activity/detail/MapTab';
import { LapsTab } from '../activity/detail/LapsTab';
import { ZonesCard } from '../activity/detail/ZonesCard';
import { PowerPeaksCard } from '../activity/detail/PowerPeaksCard';
import { ClimbsCard } from '../activity/detail/ClimbsCard';
import { getBlocksForSport, getTabsForSport, getZoneOptions, getMetricsForSport } from '../../utils/activityMetricsBySport';
import { formatDayShort } from '../../utils/dates';

export const ActivityDetailPage = ({ activity, settings, fetchStreams, onBack, onDelete, activities, pmcSeries }) => {
    const ct = useChartTheme();
    const del = useConfirmDeleteActivity(onDelete, onBack);
    const { streams, loadingStreams } = useActivityStreams(activity, fetchStreams);
    const polyline = useActivityPolyline(activity);
    // Cursor y tramo ampliado fuera del estado de la página (RF-C5): moverlos no repinta la página.
    const [cursor] = useState(createCursorStore);
    const [zoom] = useState(createCursorStore);
    useEffect(() => () => { cursor.dispose(); zoom.dispose(); }, [cursor, zoom]);
    // Otra actividad empieza sin punto señalado ni zoom.
    useEffect(() => {
        cursor.set(null, { immediate: true });
        zoom.set(null, { immediate: true });
    }, [activity?.id, cursor, zoom]);
    const [activeTab, setActiveTab] = useState('analyze');
    const [zoneType, setZoneType] = useState('hr'); // 'hr' | 'pace' | 'power'

    const {
        sport,
        isPaceBased,
        exactZoneAnalysis,
        exactPaceZoneAnalysis,
        exactPowerZoneAnalysis,
        paceThresholdIsDefault,
        proMetrics,
        trainingEffect,
        fitnessAnalysis
    } = useActivityMetrics(activity, streams, settings, activities, pmcSeries);

    const blocks = getBlocksForSport(sport);
    const route = useMemo(() => routeOf(streams, sport), [streams, sport]);
    const hasGps = !!(polyline || streams?.latlng?.data?.length);
    const showMap = blocks.tabs.map && hasGps;
    const tabs = getTabsForSport(sport, { hasGps, hasLaps: proMetrics.autoLaps?.length > 0 });
    // Solo se ofrecen los tipos de zona con tiempo registrado.
    const hasZones = (zones) => !!zones?.some((z) => z.pct > 0);
    const zoneOptions = getZoneOptions(sport, { hasHr: hasZones(exactZoneAnalysis), hasPace: hasZones(exactPaceZoneAnalysis), hasPower: hasZones(exactPowerZoneAnalysis) });
    const effectiveTab = tabs.some(t => t.id === activeTab) ? activeTab : 'analyze';
    const effectiveZone = zoneOptions.some(z => z.value === zoneType) ? zoneType : (zoneOptions[0]?.value || 'hr');

    if (!activity) return null;

    const zonesByType = { hr: exactZoneAnalysis, pace: exactPaceZoneAnalysis, power: exactPowerZoneAnalysis };

    const day = formatDayShort(activity.date, { year: true });
    const dateStr = day.charAt(0).toUpperCase() + day.slice(1);
    const speedMetric = getSpeedOrPace(activity, isPaceBased);
    const metrics = getMetricsForSport(sport, activity, proMetrics, speedMetric);
    const themeColor = getSportTheme(activity.type, ct);

    // El mapa es memo (RF-C5): con estas props estables, el cursor no lo vuelve a pintar.
    const routeMap = showMap
        ? <InteractiveMap polyline={polyline} highResCoords={streams?.latlng?.data} color={themeColor} route={route} />
        : null;

    // Alto fijo en todas las pestañas: la ventana menos la cabecera de la app y, desde `sm`, el
    // relleno vertical de `main`. Análisis se desplaza por dentro, y así el mapa puede quedarse fijo.
    const analyze = effectiveTab === 'analyze';
    return (
        <CursorContext.Provider value={cursor}>
        <ZoomContext.Provider value={zoom}>
        <div className="animate-in fade-in duration-500 bg-sunken-2 h-[calc(100dvh-var(--nav-h-total))] sm:h-[calc(100dvh-var(--nav-h-total)-1rem)] flex flex-col font-sans pb-safe">
            <DetailHeader
                activity={activity}
                activeTab={effectiveTab}
                setActiveTab={setActiveTab}
                tabs={tabs}
                onBack={onBack}
                onDelete={onDelete ? del.request : undefined}
            />

            <div className="flex-1 min-h-0 overflow-hidden relative flex flex-col w-full">
                {loadingStreams ? (
                    <div data-detail="loading" role="status" aria-label="Procesando los datos de la actividad" className="absolute inset-0 z-20 bg-surface-9 overflow-hidden">
                        <div className="max-w-content mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6">
                            <div className="space-y-4">
                                <Skeleton className="h-3 w-40" />
                                <Skeleton className="h-8 w-2/3" />
                                <div className="grid grid-cols-3 gap-4"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
                            </div>
                            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8">
                                <Skeleton className="h-[200px] sm:h-[260px] lg:h-[440px] lg:order-2" />
                                <ChartSkeleton className="h-48" label="Procesando los datos de la actividad" />
                            </div>
                        </div>
                    </div>
                ) : null}

                {/* --- ANÁLISIS --- cifras, gráficas con el mapa fijo, zonas, potencia, subidas y valoración */}
                {analyze && (
                    <div data-detail="analyze" className="flex-1 min-h-0 overflow-y-auto custom-scrollbar touch-scroll">
                        <div className="max-w-content mx-auto px-4 md:px-6 pt-6 md:pt-8 pb-[7.5rem] md:pb-32 lg:pb-8 flex flex-col gap-section md:gap-section-lg">
                            <DetailHero activity={activity} dateStr={dateStr} metrics={metrics} themeColor={themeColor} />
                            {/* En móvil es una columna (el mapa queda pegado arriba mientras duran las gráficas, salvo en
                                pantallas bajas, donde las taparía); en escritorio, gráficas a la izquierda y mapa fijo a la derecha. */}
                            <div data-detail="route" className={routeMap ? 'flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-8 lg:items-start' : ''}>
                                {routeMap && (
                                    <div data-detail="map" className="[@media(min-height:520px)]:sticky lg:sticky top-0 z-10 -mx-4 px-4 py-2 bg-sunken-2 md:-mx-6 md:px-6 lg:order-2 lg:top-4 lg:m-0 lg:p-0">
                                        <div className="h-[clamp(180px,32dvh,200px)] sm:h-[clamp(180px,32dvh,260px)] lg:h-[min(520px,calc(100dvh-var(--nav-h-total)-8rem))] rounded-2xl sm:rounded-3xl overflow-hidden shadow-card">
                                            {routeMap}
                                        </div>
                                    </div>
                                )}
                                <ActivityCharts streams={streams} sport={sport} isPaceBased={isPaceBased} blocks={blocks} />
                            </div>
                            <ZonesCard
                                zoneType={effectiveZone}
                                zoneOptions={zoneOptions}
                                onZoneTypeChange={setZoneType}
                                data={zonesByType[effectiveZone]}
                                paceThresholdIsDefault={paceThresholdIsDefault}
                            />
                            {blocks.detail.powerPeaks && <PowerPeaksCard peaks={proMetrics.powerCurve} />}
                            {blocks.detail.climbPro && <ClimbsCard climbs={proMetrics.climbPro} />}
                            <AnalysisSidebar trainingEffect={trainingEffect} fitnessAnalysis={fitnessAnalysis} />
                        </div>
                    </div>
                )}

                {effectiveTab === 'map' && <MapTab activity={activity} polyline={polyline} streams={streams} themeColor={themeColor} route={route} />}

                {effectiveTab === 'laps' && <LapsTab proMetrics={proMetrics} isPaceBased={isPaceBased} />}
            </div>
            <ConfirmDeleteActivityModal activity={del.pending} busy={del.busy} onConfirm={del.confirm} onCancel={del.cancel} />
        </div>
        </ZoomContext.Provider>
        </CursorContext.Provider>
    );
};
