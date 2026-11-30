import { useMemo, useState, useEffect } from 'react';
import {
    estimateFTP, estimateCyclingVO2max, estimateRunningVO2max,
    analyzePowerProfile, getPowerProfileBenchmarks,
    getHRVAnalysis, predictRaceTimes
} from '../utils/fitnessStatsEngine';
import { useWellnessInfo } from './useWellnessInfo';
import { sportOf } from '../utils/sport';
import { activityDayKey, addDays, parseDateKey, todayKey } from '../utils/dates';
import { weeklyLoads } from '../utils/load';
import { loadDistribution } from '../utils/loadDistribution';
import { bestAverages } from '../utils/streamTime';
import { formatNumber } from '../utils/formatters';
import { GLOSSARY } from '../utils/glossary';
import { HR_ZONE_LABELS, hrSettingsFor, hrZoneMins, secondsInZones } from '../utils/zones';

export const formatInterval = (secs) => {
    if (secs < 60) return `${secs}s`;
    if (secs < 3600) return `${secs / 60}m`;
    return `${secs / 3600}h`;
};

export const formatPace = (decimalMinutes) => {
    if (!decimalMinutes || decimalMinutes >= 20) return '>20:00';
    const mins = Math.floor(decimalMinutes);
    const secs = Math.round((decimalMinutes - mins) * 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export const TIME_INTERVALS = [1, 5, 15, 30, 60, 180, 300, 600, 1200, 2400, 3600, 7200];
export const ZONE_COLORS = ['#94a3b8', '#3b82f6', '#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7'];

export const useFitnessAnalytics = (activities, settings, options = {}) => {
    const {
        loadHistoricalStreams,
        isLoadingHistoricalStreams = false,
        hasLoadedHistoricalStreams = false,
        // Deporte de las curvas, récords y VO₂max: lo decide la pestaña (spec-b7, RF-3).
        sport = 'bike',
        // Con potenciómetro la curva de potencia se ofrece aunque aún no haya telemetría.
        hasPowerMeter = false
    } = options;

    const [powerUnit, setPowerUnit] = useState('w'); // 'w' or 'wkg'
    const [selectedDurs, setSelectedDurs] = useState(new Set([5, 15, 30, 60, 300, 'eftp']));
    const [showPowerConfig, setShowPowerConfig] = useState(false);
    const [balanceDays, setBalanceDays] = useState(28);

    // null = sin elegir: manda el valor por defecto del deporte.
    const [curveChoice, setCurveType] = useState(null);
    const [mmpTimeframe, setMmpTimeframe] = useState('90d');
    const [intensityTimeframe, setIntensityTimeframe] = useState('28d');
    const [powerProfileTimeframe, setPowerProfileTimeframe] = useState('90d');
    const [peaksViewMode, setPeaksViewMode] = useState('period'); // 'period' | 'alltime'

    // Carga automática de telemetría histórica bajo demanda al seleccionar rangos amplios
    useEffect(() => {
        const needsHistorical = mmpTimeframe === '1y' || mmpTimeframe === 'all' ||
            powerProfileTimeframe === '1y' || powerProfileTimeframe === 'all' ||
            peaksViewMode === 'alltime';

        if (needsHistorical && loadHistoricalStreams && !hasLoadedHistoricalStreams && !isLoadingHistoricalStreams) {
            loadHistoricalStreams();
        }
    }, [mmpTimeframe, powerProfileTimeframe, peaksViewMode, loadHistoricalStreams, hasLoadedHistoricalStreams, isLoadingHistoricalStreams]);

    // Estadísticas de cobertura de telemetría
    const telemetryStats = useMemo(() => {
        if (!activities || activities.length === 0) {
            return { total: 0, withStreams: 0, percentage: 0 };
        }
        const total = activities.length;
        const withStreams = activities.filter(a => !!(a.streams_data?.time?.data || a.streams_data?.time)).length;
        const percentage = total > 0 ? Math.round((withStreams / total) * 100) : 0;
        return { total, withStreams, percentage };
    }, [activities]);

    // Call the wellness hook for real Garmin data
    const { wellnessMetrics } = useWellnessInfo(activities, settings);

    const stats = useMemo(() => {
        if (!activities || activities.length === 0) {
            return {
                vo2: { run: { vo2max: 0 }, bike: { vo2max: 0 } },
                ftp: {}, profile: null, powerProfile: null, balance: null,
                hrv: null, racePredictions: null
            };
        }

        const runVo2Result = estimateRunningVO2max(activities, settings);
        const bikeVo2Result = estimateCyclingVO2max(activities, settings);

        const ftp = estimateFTP(activities, settings);
        const profile = analyzePowerProfile(ftp);

        const ppDays = powerProfileTimeframe === '90d' ? 90 : (powerProfileTimeframe === '1y' ? 365 : null);
        const powerProfile = getPowerProfileBenchmarks(activities, settings, ftp.eFTP, { days: ppDays });

        const balance = loadDistribution(activities, settings, balanceDays);
        const hrv = getHRVAnalysis(activities, wellnessMetrics);
        const racePredictions = predictRaceTimes(runVo2Result.vo2max, activities);

        return {
            vo2: { run: runVo2Result, bike: bikeVo2Result },
            ftp, profile, powerProfile, balance, hrv, racePredictions
        };
    }, [activities, settings, balanceDays, wellnessMetrics, powerProfileTimeframe]);

    const currentVo2Obj = sport === 'run' ? stats.vo2.run : stats.vo2.bike;
    const currentVo2 = currentVo2Obj.vo2max;
    const vo2Level = currentVo2 <= 0 ? { l: '--', c: '#94a3b8' } :
        currentVo2 < 35 ? { l: 'Pobre', c: '#ef4444' } :
        currentVo2 < 42 ? { l: 'Regular', c: '#f97316' } :
        currentVo2 < 50 ? { l: 'Bueno', c: '#22c55e' } :
        currentVo2 < 60 ? { l: 'Excelente', c: '#3b82f6' } :
        { l: 'Superior', c: '#8b5cf6' };

    // ── ZONA 3 y ZONA 4 ANALYTICS ──
    const analytics = useMemo(() => {
        if (!activities || activities.length === 0) {
            return {
                zonesChart: [], weeklyChart: [],
                curves: { all: { spd: [], hr: [], pwr: [] }, bike: { spd: [], hr: [], pwr: [] }, run: { spd: [], hr: [], pwr: [] } },
                allTimeCurves: { all: { spd: [], hr: [], pwr: [] }, bike: { spd: [], hr: [], pwr: [] }, run: { spd: [], hr: [], pwr: [] } },
                efData: { bike: [], bikeSpeed: [], run: [] },
                periodPeaks: { all: { hr: {}, spd: {}, pwr: {} }, bike: { hr: {}, spd: {}, pwr: {} }, run: { hr: {}, spd: {}, pwr: {} } },
                allTimePeaks: { all: { hr: {}, spd: {}, pwr: {} }, bike: { hr: {}, spd: {}, pwr: {} }, run: { hr: {}, spd: {}, pwr: {} } },
                peaksRecord: { all: { hr: {}, spd: {}, pwr: {} }, bike: { hr: {}, spd: {}, pwr: {} }, run: { hr: {}, spd: {}, pwr: {} } }
            };
        }

        const today = new Date();
        const date90DaysAgo = new Date(today);
        date90DaysAgo.setDate(today.getDate() - 90);

        let dateMmp = null;
        if (mmpTimeframe === '90d') {
            dateMmp = new Date(today);
            dateMmp.setDate(today.getDate() - 90);
        } else if (mmpTimeframe === '1y') {
            dateMmp = new Date(today);
            dateMmp.setDate(today.getDate() - 365);
        }

        // «Horas por zona»: N días contando hoy, como el resto de rangos.
        const intensityFrom = addDays(todayKey(), intensityTimeframe === '90d' ? -89 : -27);

        const zonesData = [0, 0, 0, 0, 0, 0, 0];
        const sortedActivities = [...activities].sort((a, b) => new Date(a.date) - new Date(b.date));

        const initPeaks = () => {
            const p = {};
            TIME_INTERVALS.forEach(i => {
                p[i] = { value: 0, actId: null, actName: '', actDate: '' };
            });
            return p;
        };

        const periodPeaks = {
            all: { hr: initPeaks(), spd: initPeaks(), pwr: initPeaks() },
            bike: { hr: initPeaks(), spd: initPeaks(), pwr: initPeaks() },
            run: { hr: initPeaks(), spd: initPeaks(), pwr: initPeaks() }
        };

        const allTimePeaks = {
            all: { hr: initPeaks(), spd: initPeaks(), pwr: initPeaks() },
            bike: { hr: initPeaks(), spd: initPeaks(), pwr: initPeaks() },
            run: { hr: initPeaks(), spd: initPeaks(), pwr: initPeaks() }
        };

        // Bici: por vatios (`bike`) y por velocidad (`bikeSpeed`), para quien no tiene potenciómetro.
        const efData = { bike: [], bikeSpeed: [], run: [] };

        const updatePeak = (targetPeaks, sport, metric, window, value, act) => {
            if (value > targetPeaks[sport][metric][window].value) {
                targetPeaks[sport][metric][window] = { value, actId: act.id, actName: act.name, actDate: act.date };
            }
        };

        sortedActivities.forEach(act => {
            const actDate = new Date(act.date);
            const sport = sportOf(act.type);
            const isBike = sport === 'bike';
            const isRun = sport === 'run';

            if (actDate >= date90DaysAgo && (isBike || isRun) && act.hr_avg > 80 && act.duration >= 20) {
                const speedMs = act.speed_avg || 0;
                const baseDateLabel = actDate.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
                if (isBike && act.watts_avg > 40) {
                    efData.bike.push({
                        date: act.date,
                        dateLabel: baseDateLabel,
                        ef: Number((act.watts_avg / act.hr_avg).toFixed(2)),
                        name: act.name,
                        id: act.id,
                        hr: Math.round(act.hr_avg),
                        watts: Math.round(act.watts_avg)
                    });
                }
                if (isBike && speedMs > 2) {
                    efData.bikeSpeed.push({
                        date: act.date,
                        dateLabel: baseDateLabel,
                        ef: Number(((speedMs * 60) / act.hr_avg).toFixed(2)),
                        name: act.name,
                        id: act.id,
                        hr: Math.round(act.hr_avg),
                        speed: formatNumber(speedMs * 3.6, 1)
                    });
                }
                if (isRun && speedMs > 2) {
                    efData.run.push({
                        date: act.date,
                        dateLabel: baseDateLabel,
                        ef: Number(((speedMs * 60) / act.hr_avg).toFixed(2)),
                        name: act.name,
                        id: act.id,
                        hr: Math.round(act.hr_avg),
                        pace: formatPace((16.6666667 / speedMs))
                    });
                }
            }

            if (act.streams_data?.time) {
                const timeData = act.streams_data.time.data;
                const inPeriod = !dateMmp || actDate >= dateMmp;

                if (act.streams_data.heartrate) {
                    const hrData = act.streams_data.heartrate.data;
                    if (activityDayKey(act.date) >= intensityFrom) {
                        const userZones = hrSettingsFor(act.type, settings)?.zones;
                        if (userZones?.length) {
                            secondsInZones(hrData, timeData, hrZoneMins(userZones), { ignore: (hr) => !(hr > 0) })
                                .forEach((secs, i) => { if (i < 7) zonesData[i] += secs; });
                        }
                    }

                    bestAverages(hrData, timeData, TIME_INTERVALS, { hr: true }).forEach((peak, idx) => {
                        const w = TIME_INTERVALS[idx];
                        if (peak > 0) {
                            // Récords absolutos (histórico de siempre)
                            updatePeak(allTimePeaks, 'all', 'hr', w, peak, act);
                            if (isBike) updatePeak(allTimePeaks, 'bike', 'hr', w, peak, act);
                            if (isRun) updatePeak(allTimePeaks, 'run', 'hr', w, peak, act);

                            // Récords del periodo seleccionado
                            if (inPeriod) {
                                updatePeak(periodPeaks, 'all', 'hr', w, peak, act);
                                if (isBike) updatePeak(periodPeaks, 'bike', 'hr', w, peak, act);
                                if (isRun) updatePeak(periodPeaks, 'run', 'hr', w, peak, act);
                            }
                        }
                    });
                }

                if (act.streams_data.velocity_smooth) {
                    const spdData = act.streams_data.velocity_smooth.data;
                    bestAverages(spdData, timeData, TIME_INTERVALS).forEach((peak, idx) => {
                        const w = TIME_INTERVALS[idx];
                        if (peak > 0) {
                            // Récords absolutos
                            updatePeak(allTimePeaks, 'all', 'spd', w, peak, act);
                            if (isBike) updatePeak(allTimePeaks, 'bike', 'spd', w, peak, act);
                            if (isRun) updatePeak(allTimePeaks, 'run', 'spd', w, peak, act);

                            // Récords del periodo
                            if (inPeriod) {
                                updatePeak(periodPeaks, 'all', 'spd', w, peak, act);
                                if (isBike) updatePeak(periodPeaks, 'bike', 'spd', w, peak, act);
                                if (isRun) updatePeak(periodPeaks, 'run', 'spd', w, peak, act);
                            }
                        }
                    });
                }

                if (act.streams_data.watts) {
                    const pwrData = act.streams_data.watts.data;
                    bestAverages(pwrData, timeData, TIME_INTERVALS).forEach((peak, idx) => {
                        const w = TIME_INTERVALS[idx];
                        if (peak > 0) {
                            // Récords absolutos
                            updatePeak(allTimePeaks, 'all', 'pwr', w, peak, act);
                            if (isBike) updatePeak(allTimePeaks, 'bike', 'pwr', w, peak, act);
                            if (isRun) updatePeak(allTimePeaks, 'run', 'pwr', w, peak, act);

                            // Récords del periodo
                            if (inPeriod) {
                                updatePeak(periodPeaks, 'all', 'pwr', w, peak, act);
                                if (isBike) updatePeak(periodPeaks, 'bike', 'pwr', w, peak, act);
                                if (isRun) updatePeak(periodPeaks, 'run', 'pwr', w, peak, act);
                            }
                        }
                    });
                }
            }
        });

        const weeklyFrom = addDays(todayKey(), -89);
        const weeklyChart = weeklyLoads(activities.filter((a) => activityDayKey(a.date) >= weeklyFrom)).map((w) => ({
            dateLabel: parseDateKey(w.week).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
            tss: w.tss,
            hours: w.hours
        }));
        const zonesChart = zonesData.map((secs, i) => ({
            name: HR_ZONE_LABELS[i],
            hours: Number((secs / 3600).toFixed(1)),
            fill: ZONE_COLORS[i]
        }));

        // Curvas para el periodo seleccionado
        const curves = { all: { spd: [], hr: [], pwr: [] }, bike: { spd: [], hr: [], pwr: [] }, run: { spd: [], hr: [], pwr: [] } };
        ['all', 'bike', 'run'].forEach(sport => {
            curves[sport].spd = TIME_INTERVALS.map(i => {
                const pk = periodPeaks[sport].spd[i];
                if (sport === 'run' && pk.value > 0.1) {
                    return { name: formatInterval(i), value: Number((16.6666667 / pk.value).toFixed(2)), rawSpeed: pk.value, actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
                }
                return { name: formatInterval(i), value: Number((pk.value * 3.6).toFixed(1)), rawSpeed: pk.value, actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
            }).filter(d => sport === 'run' ? (d.value > 0 && d.value < 20) : d.value > 0);

            curves[sport].hr = TIME_INTERVALS.map(i => {
                const pk = periodPeaks[sport].hr[i];
                return { name: formatInterval(i), value: Math.round(pk.value), actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
            }).filter(d => d.value > 0);

            curves[sport].pwr = TIME_INTERVALS.map(i => {
                const pk = periodPeaks[sport].pwr[i];
                return { name: formatInterval(i), value: Math.round(pk.value), actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
            }).filter(d => d.value > 0);
        });

        // Curvas históricas absolutas
        const allTimeCurves = { all: { spd: [], hr: [], pwr: [] }, bike: { spd: [], hr: [], pwr: [] }, run: { spd: [], hr: [], pwr: [] } };
        ['all', 'bike', 'run'].forEach(sport => {
            allTimeCurves[sport].spd = TIME_INTERVALS.map(i => {
                const pk = allTimePeaks[sport].spd[i];
                if (sport === 'run' && pk.value > 0.1) {
                    return { name: formatInterval(i), value: Number((16.6666667 / pk.value).toFixed(2)), rawSpeed: pk.value, actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
                }
                return { name: formatInterval(i), value: Number((pk.value * 3.6).toFixed(1)), rawSpeed: pk.value, actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
            }).filter(d => sport === 'run' ? (d.value > 0 && d.value < 20) : d.value > 0);

            allTimeCurves[sport].hr = TIME_INTERVALS.map(i => {
                const pk = allTimePeaks[sport].hr[i];
                return { name: formatInterval(i), value: Math.round(pk.value), actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
            }).filter(d => d.value > 0);

            allTimeCurves[sport].pwr = TIME_INTERVALS.map(i => {
                const pk = allTimePeaks[sport].pwr[i];
                return { name: formatInterval(i), value: Math.round(pk.value), actId: pk.actId, actName: pk.actName, actDate: pk.actDate };
            }).filter(d => d.value > 0);
        });

        return {
            zonesChart,
            weeklyChart,
            curves,
            allTimeCurves,
            efData,
            periodPeaks,
            allTimePeaks,
            peaksRecord: peaksViewMode === 'alltime' ? allTimePeaks : periodPeaks
        };
    }, [activities, settings, mmpTimeframe, intensityTimeframe, peaksViewMode]);

    // Sin potenciómetro los vatios medios de Strava son estimados: la EF de bici sale de la velocidad.
    const efKind = sport === 'run' ? 'pace' : (hasPowerMeter ? 'power' : 'speed');
    const ef = {
        kind: efKind,
        data: analytics.efData[{ pace: 'run', power: 'bike', speed: 'bikeSpeed' }[efKind]]
    };

    // La curva de potencia solo se ofrece con datos (o, en bici, con potenciómetro).
    const offersPowerCurve = (sport === 'bike' && hasPowerMeter) ||
        Object.values(analytics.allTimePeaks?.[sport]?.pwr || {}).some((peak) => peak.value > 0);
    const curveTypes = offersPowerCurve ? ['power', 'speed', 'hr'] : ['speed', 'hr'];
    const curveType = curveTypes.includes(curveChoice)
        ? curveChoice
        // Sin potenciómetro no se salta sola a Potencia cuando cargan streams antiguos con vatios.
        : (sport === 'bike' && hasPowerMeter ? 'power' : 'speed');

    const currentCurve = useMemo(() => {
        if (!analytics?.curves) return [];
        if (curveType === 'power') return analytics.curves[sport]?.pwr || [];
        if (curveType === 'speed') return analytics.curves[sport]?.spd || [];
        return analytics.curves[sport]?.hr || [];
    }, [analytics, sport, curveType]);

    const isPace = sport === 'run' && curveType === 'speed';
    const curveColor = curveType === 'hr' ? '#ef4444' : (curveType === 'power' ? '#fbbf24' : (isPace ? '#ea580c' : '#2563eb'));
    const curveUnit = curveType === 'power' ? 'w' : (isPace ? '/km' : (curveType === 'speed' ? 'km/h' : 'lpm'));

    // Merge actual + modeled power curve for chart
    const curveChartData = useMemo(() => {
        if (!stats.ftp.powerCurve?.length) return [];
        const durations = [...new Set([...stats.ftp.powerCurve.map(p => p.secs), ...stats.ftp.modeledCurve.map(p => p.secs)])].sort((a, b) => a - b);
        return durations.map(s => {
            const actual = stats.ftp.powerCurve.find(p => p.secs === s);
            const modeled = stats.ftp.modeledCurve.find(p => p.secs === s);
            return { name: formatInterval(s), secs: s, actual: actual?.power || null, modeled: modeled?.power || null };
        });
    }, [stats.ftp]);

    // Pre-process Power Profile Chart Data based on selection
    const ppChartData = useMemo(() => {
        if (!stats.powerProfile) return [];
        const { userPoints, references, weight, eFTP } = stats.powerProfile;

        const data = userPoints.filter(p => selectedDurs.has(p.duration)).map(p => {
            const factor = powerUnit === 'w' ? weight : 1;
            const entry = {
                name: p.label,
                duration: p.duration,
                'Usuario': powerUnit === 'w' ? p.power : p.wKg
            };

            references.forEach(ref => {
                const key = p.duration === 5 ? '5s' : p.duration === 15 ? '15s' : p.duration === 30 ? '30s' :
                    p.duration === 60 ? '60s' : formatInterval(p.duration);
                entry[ref.category] = Number((ref[key] * factor).toFixed(powerUnit === 'w' ? 0 : 2));
            });
            return entry;
        });

        if (selectedDurs.has('eftp')) {
            const entry = { name: GLOSSARY.ftpEstimated.name, duration: 3601 };
            const factor = powerUnit === 'w' ? weight : 1;
            entry['Usuario'] = powerUnit === 'w' ? eFTP : Number((eFTP / weight).toFixed(2));

            references.forEach(ref => {
                entry[ref.category] = Number((ref['60m'] * factor).toFixed(powerUnit === 'w' ? 0 : 2));
            });
            data.push(entry);
        }

        return data.sort((a, b) => a.duration - b.duration);
    }, [stats.powerProfile, powerUnit, selectedDurs]);

    const toggleDur = (d) => {
        const next = new Set(selectedDurs);
        if (next.has(d)) next.delete(d);
        else next.add(d);
        setSelectedDurs(next);
    };

    const configFTP = Number(settings?.bike?.ftp) || 0;
    const ftpDiff = stats.ftp.eFTP && configFTP ? stats.ftp.eFTP - configFTP : null;

    return {
        // UI states & setters
        powerUnit, setPowerUnit,
        selectedDurs, toggleDur,
        showPowerConfig, setShowPowerConfig,
        balanceDays, setBalanceDays,
        curveType, setCurveType,
        curveTypes,
        mmpTimeframe, setMmpTimeframe,
        intensityTimeframe, setIntensityTimeframe,
        powerProfileTimeframe, setPowerProfileTimeframe,
        peaksViewMode, setPeaksViewMode,

        // Telemetry & historical loading
        telemetryStats,
        isLoadingHistoricalStreams,
        hasLoadedHistoricalStreams,

        // Computed stats & engine results
        stats,
        currentVo2,
        vo2Level,
        analytics,
        ef,
        currentCurve,
        isPace,
        curveColor,
        curveUnit,
        curveChartData,
        ppChartData,
        configFTP,
        ftpDiff
    };
};
