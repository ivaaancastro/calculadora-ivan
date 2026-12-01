import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { IconButton, Modal } from '../ui';
import { useCalendarDate } from '../../hooks/useCalendarDate';
import { useCalendarData } from '../../hooks/useCalendarData';
import { usePlanEditor } from '../../hooks/usePlanEditor';
import { useWorkoutDragDrop } from '../../hooks/useWorkoutDragDrop';
import { ActivityHeatmap } from '../charts/ActivityHeatmap';
import { WorkoutViewerModal } from '../calendar/WorkoutViewerModal';
import { CalendarMonthView } from '../calendar/CalendarMonthView';
import { PlannerModal } from '../calendar/PlannerModal';
import { MonthHero } from '../calendar/MonthHero';
import { buildMonthSummary } from '../../utils/monthSummary';
import { monthTitle } from '../../utils/monthTitle';
import { buildDayLoadLevels } from '../../utils/calendarLoad';
import { useSportPresence } from '../../hooks/useSportPresence';

export const CalendarPage = ({ activities, plannedWorkouts = [], addPlannedWorkout, deletePlannedWorkout, updatePlannedWorkout, settings, pmcSeries = [], onSelectActivity }) => {
    const presence = useSportPresence(activities);
    const { year, month, prevMonth, nextMonth, goToday } = useCalendarDate();

    const {
        isModalOpen, setIsModalOpen, isPastingString, setIsPastingString, pasteText, setPasteText,
        draggedBlockIdx, viewingPlan, setViewingPlan, editingPlanId, selectedDateForPlan,
        newPlan, setNewPlan, isSaving,
        applyTemplate, handleDragBlockStart, handleDragBlockOver, handleDropBlock, handleDragBlockEnd,
        addBlock, addStepToRepeat, updateStep, removeStep, updateBlock, removeBlock,
        handleMagicPaste, handleOpenPlanModal, handleEditPlan, handleSavePlan, handleDeletePlan,
    } = usePlanEditor({ settings, addPlannedWorkout, updatePlannedWorkout, deletePlannedWorkout });

    const {
        dragOverDate, handleDragStart, handleDragOver, handleDragLeave, handleDrop,
    } = useWorkoutDragDrop(updatePlannedWorkout);

    const { activitiesByDate, fullPmcByDate, calendarGrid } = useCalendarData({
        activities, plannedWorkouts, pmcSeries, year, month,
    });

    const loadLevels = useMemo(() => buildDayLoadLevels(activitiesByDate, calendarGrid), [activitiesByDate, calendarGrid]);

    const monthSummary = useMemo(
        () => buildMonthSummary({ activities, plannedWorkouts, year, month }),
        [activities, plannedWorkouts, year, month],
    );

    return (
        <>
            <div data-cal="root" className="flex flex-col bg-surface rounded-xl border border-line overflow-hidden mb-6 shadow-card">

                {/* HEADER */}
                <div data-cal="header" className="flex items-center justify-between px-3 sm:px-5 py-3 sm:py-4 bg-transparent border-b border-line">
                    <div className="flex items-center gap-2 sm:gap-3">
                        <h2 className="text-base sm:text-2xl font-semibold text-ink-2 tracking-tight flex items-center">
                            {monthTitle(year, month)}
                        </h2>
                        <button onClick={goToday} data-cal="today-btn" className="min-h-[44px] min-w-[44px] text-[12px] font-medium text-ink-3 hover:text-danger-ink-2 active:scale-press transition-paint ml-1 sm:ml-2 bg-sunken shadow-inset-line px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full">Hoy</button>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <div data-cal="month-nav" className="flex items-center border border-line rounded-lg overflow-hidden ml-1 sm:ml-2">
                            <IconButton variant="ghost" onClick={prevMonth} className="w-11 h-11" title="Mes anterior" label="Mes anterior" icon={ChevronLeft} iconSize={18} />
                            <div className="w-px h-5 bg-fill-7"></div>
                            <IconButton variant="ghost" onClick={nextMonth} className="w-11 h-11" title="Mes siguiente" label="Mes siguiente" icon={ChevronRight} iconSize={18} />
                        </div>
                    </div>
                </div>

                <MonthHero
                    summary={monthSummary}
                    heatmap={<ActivityHeatmap activities={activities} />}
                    onPlan={() => handleOpenPlanModal({ stopPropagation() {} }, new Date())}
                />

                <CalendarMonthView
                        activitiesByDate={activitiesByDate}
                        calendarGrid={calendarGrid}
                        loadLevels={loadLevels}
                        dragOverDate={dragOverDate}
                        fullPmcByDate={fullPmcByDate}
                        handleDragLeave={handleDragLeave}
                        handleDragOver={handleDragOver}
                        handleDragStart={handleDragStart}
                        handleDrop={handleDrop}
                        handleOpenPlanModal={handleOpenPlanModal}
                        onSelectActivity={onSelectActivity}
                        setViewingPlan={setViewingPlan}
                />



            </div>

            {/* MODAL PLANIFICADOR */}
            {isModalOpen && (
                <PlannerModal
                    addBlock={addBlock}
                    addStepToRepeat={addStepToRepeat}
                    applyTemplate={applyTemplate}
                    draggedBlockIdx={draggedBlockIdx}
                    editingPlanId={editingPlanId}
                    handleDragBlockEnd={handleDragBlockEnd}
                    handleDragBlockOver={handleDragBlockOver}
                    handleDragBlockStart={handleDragBlockStart}
                    handleDropBlock={handleDropBlock}
                    handleMagicPaste={handleMagicPaste}
                    handleSavePlan={handleSavePlan}
                    isModalOpen={isModalOpen}
                    isPastingString={isPastingString}
                    isSaving={isSaving}
                    newPlan={newPlan}
                    pasteText={pasteText}
                    removeBlock={removeBlock}
                    removeStep={removeStep}
                    selectedDateForPlan={selectedDateForPlan}
                    setIsModalOpen={setIsModalOpen}
                    setIsPastingString={setIsPastingString}
                    setNewPlan={setNewPlan}
                    setPasteText={setPasteText}
                    settings={settings}
                    updateBlock={updateBlock}
                    updateStep={updateStep}
                />
            )}
            {/* MODAL VER ENTRENAMIENTO PLANEADO */}
            {viewingPlan && (
                <Modal open={!!viewingPlan} onClose={() => setViewingPlan(null)} variant="viewer" labelledBy="plan-viewer-title" closeOnBackdrop>
                    <WorkoutViewerModal
                        workout={viewingPlan}
                        hasPowerMeter={presence.powerMeter !== 'no'}
                        onClose={() => setViewingPlan(null)}
                        onDelete={(e) => handleDeletePlan(e, viewingPlan.id)}
                        onEdit={() => handleEditPlan(viewingPlan)}
                    />
                </Modal>
            )}
        </>
    );
};

export default CalendarPage;
