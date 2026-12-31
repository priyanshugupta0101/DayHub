import React, { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { MonthSummary, TasksByDate, ThemeId } from '../../types';
import { getThemeTokens } from '../../config/themes';
import { MONTH_LONG, getMonthlyBreakdown } from '../../utils/date';

interface MonthlyOverviewProps {
  year: number;
  selectedDate: string;
  tasksByDate: TasksByDate;
  themeId: ThemeId;
  darkMode: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onJumpToMonth: (year: number, monthIndex: number) => void;
}

const RING_SIZE = 74;
const RING_CENTER = RING_SIZE / 2;
const RING_RADIUS = 29;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getRunningMonthIndex(year: number): number {
  const now = new Date();
  const realYear = now.getFullYear();
  if (year < realYear) return 11;
  if (year === realYear) return now.getMonth();
  // Pre-launch year (e.g., 2027 viewed in Dec 2026): start with January active
  return 0;
}

export const MonthlyOverview: React.FC<MonthlyOverviewProps> = ({
  year,
  selectedDate,
  tasksByDate,
  themeId,
  darkMode,
  isOpen,
  onToggleOpen,
  onJumpToMonth,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);
  const months: MonthSummary[] = useMemo(
    () => getMonthlyBreakdown(tasksByDate, year),
    [tasksByDate, year]
  );

  const runningMonthIndex = useMemo(() => getRunningMonthIndex(year), [year]);

  const ringMonths = useMemo(
    () => months.filter((m) => m.month <= runningMonthIndex),
    [months, runningMonthIndex]
  );

  const upcomingMonths = useMemo(
    () => months.filter((m) => m.month > runningMonthIndex),
    [months, runningMonthIndex]
  );

  const totalActiveDays = useMemo(
    () => months.reduce((sum, m) => sum + m.activeDays, 0),
    [months]
  );

  const totalCompletedTasks = useMemo(
    () => months.reduce((sum, m) => sum + m.completedTasks, 0),
    [months]
  );

  const selectedMonth = selectedDate.startsWith(`${year}-`)
    ? Number(selectedDate.slice(5, 7)) - 1
    : -1;

  const trackColor = darkMode ? '#232c27' : '#e8ece8';

  return (
    <section
      id="monthly-overview"
      aria-label="Monthly overview"
      className="scroll-mt-24"
    >
      <div className="rounded-[26px] border border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors dark:border-white/[0.08] dark:bg-[#151b18] dark:shadow-none">
        {/* Dropdown toggle header */}
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          aria-controls="monthly-overview-panel"
          className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-[26px] p-5 text-left transition-colors hover:bg-[#f8f9f8] focus-visible:outline-none focus-visible:ring-2 sm:px-7 sm:py-5 dark:hover:bg-[#19201c]"
          style={{ ['--tw-ring-color' as string]: tokens.ring }}
        >
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-display text-[19px] font-bold tracking-tight text-[#17201b] dark:text-[#eef2ef]">
              {year} by Month
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#64736a] dark:text-[#8fa096]">
              {totalActiveDays} active {totalActiveDays === 1 ? 'day' : 'days'}
              {' · '}
              {totalCompletedTasks} {totalCompletedTasks === 1 ? 'task' : 'tasks'} done
            </span>
          </div>

          <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-[#64736a] dark:text-[#93a49a]">
            <span className="hidden sm:inline">{isOpen ? 'Hide' : 'Show'}</span>
            <ChevronDown
              size={18}
              className={`transition-transform duration-200 ease-out ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        {/* Compact collapsible monthly panel */}
        {isOpen && (
          <div
            id="monthly-overview-panel"
            className="animate-subtle-rise border-t border-black/[0.06] px-5 pb-5 pt-4 sm:px-7 sm:pb-6 dark:border-white/[0.07]"
          >
            {/* Running & past months shown in compact circular Daily Ring style */}
            <div
              className={`grid gap-3 ${
                ringMonths.length === 1
                  ? 'grid-cols-1 sm:max-w-[300px]'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {ringMonths.map((m) => {
                const isSelected = m.month === selectedMonth;
                const isRunning = m.month === runningMonthIndex;
                const ratio = m.daysInMonth > 0 ? Math.min(1, m.activeDays / m.daysInMonth) : 0;
                const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);
                const strokeColor =
                  ratio >= 1
                    ? tokens.levels[4]
                    : ratio >= 0.5
                    ? tokens.levels[3]
                    : tokens.accent;

                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => onJumpToMonth(year, m.month)}
                    className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                      isSelected
                        ? 'border-black/[0.1] bg-[#f4f6f4] dark:border-white/[0.12] dark:bg-[#1e2622]'
                        : 'border-black/[0.06] bg-[#fafbfa] hover:bg-[#f2f4f2] dark:border-white/[0.07] dark:bg-[#181f1b] dark:hover:bg-[#1e2722]'
                    }`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  >
                    {/* Circular progress ring matching the daily ring style */}
                    <div className="relative h-[74px] w-[74px] shrink-0">
                      <svg
                        width={RING_SIZE}
                        height={RING_SIZE}
                        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
                        aria-hidden="true"
                      >
                        <circle
                          cx={RING_CENTER}
                          cy={RING_CENTER}
                          r={RING_RADIUS}
                          fill="none"
                          stroke={trackColor}
                          strokeWidth="7"
                        />
                        {ratio > 0 && (
                          <circle
                            cx={RING_CENTER}
                            cy={RING_CENTER}
                            r={RING_RADIUS}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={RING_CIRCUMFERENCE}
                            strokeDashoffset={dashOffset}
                            transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
                            style={{ transition: 'stroke-dashoffset 320ms ease' }}
                          />
                        )}
                      </svg>
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-[13px] font-bold tabular-nums text-[#17201b] dark:text-[#eef2ef]">
                        {m.activeDays}/{m.daysInMonth}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-[15px] font-bold text-[#17201b] dark:text-[#eef2ef]">
                          {MONTH_LONG[m.month]}
                        </span>
                        {isRunning && (
                          <span
                            className="text-[10px] font-semibold uppercase tracking-wider"
                            style={{ color: tokens.accentText }}
                          >
                            Current
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#64736a] dark:text-[#8fa096]">
                        {m.activeDays} of {m.daysInMonth} days
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#75847b] dark:text-[#86978d]">
                        {m.completedTasks} {m.completedTasks === 1 ? 'task' : 'tasks'} done
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Upcoming months kept compact (non-circular) so panel stays slim */}
            {upcomingMonths.length > 0 && (
              <div className="mt-3.5 border-t border-black/[0.05] pt-3.5 dark:border-white/[0.06]">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {upcomingMonths.map((m) => {
                    const isSelected = m.month === selectedMonth;
                    return (
                      <button
                        key={m.month}
                        type="button"
                        onClick={() => onJumpToMonth(year, m.month)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                          isSelected
                            ? 'border-black/[0.1] bg-[#f2f4f2] dark:border-white/[0.12] dark:bg-[#1e2622]'
                            : 'border-black/[0.05] bg-transparent hover:bg-[#f6f7f6] dark:border-white/[0.06] dark:hover:bg-[#1a221d]'
                        }`}
                        style={{ ['--tw-ring-color' as string]: tokens.ring }}
                      >
                        <span className="font-display text-xs font-semibold text-[#17201b] dark:text-[#d8e1db]">
                          {m.label}
                        </span>
                        <span className="whitespace-nowrap font-mono text-[10px] tabular-nums text-[#75847b] dark:text-[#86978d]">
                          {m.activeDays}/{m.daysInMonth}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
