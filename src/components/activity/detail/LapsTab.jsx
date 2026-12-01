import React from 'react';
import { Card } from '../../ui';

const TH = 'px-4 py-3 font-semibold';
const TD = 'px-4 py-3 text-right';

export const LapsTab = ({ proMetrics, isPaceBased }) => {
    const laps = proMetrics.autoLaps;
    const best = Math.max(...laps.map((l) => l.rawSpeed));
    const hasPower = laps.some((l) => l.pwrAvg);
    const hasCadence = laps.some((l) => l.cadAvg);
    return (
        <div className="h-full overflow-y-auto custom-scrollbar">
            <div className="max-w-content mx-auto px-4 md:px-6 py-6 md:py-8 space-y-4 pb-24">
                <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-ink">Intervalos</h2>
                    <p className="text-[12px] text-ink-4">Segmentación automática ({isPaceBased ? '1 km' : '5 km'})</p>
                </div>
                <Card data-detail="laps" variant="detail" className="overflow-hidden">
                    <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="text-2xs uppercase tracking-[0.08em] text-ink-4 border-b border-hairline">
                                <th className={TH}>#</th>
                                <th className={TH}>Tiempo</th>
                                <th className={`${TH} text-right`}>Dist (km)</th>
                                <th className={`${TH} text-right`}>{isPaceBased ? 'Ritmo' : 'Vel. (km/h)'}</th>
                                {hasPower && <th className={`${TH} text-right`}>Pot (W)</th>}
                                <th className={`${TH} text-right`}>FC (lpm)</th>
                                {hasCadence && <th className={`${TH} text-right`}>Cad</th>}
                                <th className={`${TH} text-right`}>Desnivel</th>
                            </tr>
                        </thead>
                        <tbody className="font-mono text-[12px] tabular-nums text-ink-3 divide-y divide-hairline">
                            {laps.map((lap) => {
                                const fastest = lap.rawSpeed === best;
                                return (
                                    <tr key={lap.index} data-detail={fastest ? 'lap-fast' : 'lap'} className={fastest ? 'bg-speed-tint shadow-[inset_3px_0_0_rgb(var(--speed))]' : ''}>
                                        <td className="px-4 py-3 text-ink-4">{lap.index}</td>
                                        <td className="px-4 py-3 font-semibold text-ink">{lap.timeStr}</td>
                                        <td className={TD}>{lap.distanceKm}</td>
                                        <td className={`${TD} font-semibold ${fastest ? 'text-speed-ink' : 'text-ink'}`}>{lap.speedVal}</td>
                                        {hasPower && <td className={`${TD} text-power-ink`}>{lap.pwrAvg ?? '--'}</td>}
                                        <td className={`${TD} text-hr-ink`}>{lap.hrAvg || '--'}</td>
                                        {hasCadence && <td className={TD}>{lap.cadAvg ?? '--'}</td>}
                                        <td className={TD}>+{lap.elev} m</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    </div>
                </Card>
            </div>
        </div>
    );
};
