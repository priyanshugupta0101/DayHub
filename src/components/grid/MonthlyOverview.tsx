import React, { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { MonthSummary, TasksByDate, ThemeId } from '../../types';
import { getThemeTokens } from '../../config/themes';
import { getMonthlyBreakdown } from '../../utils/date';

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

        {/* Collapsible 12-month breakdown panel */}
        {isOpen && (
          <div
            id="monthly-overview-panel"
            className="animate-subtle-rise border-t border-black/[0.06] px-5 pb-6 pt-5 sm:px-7 sm:pb-7 dark:border-white/[0.07]"
          >
            <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-3 lg:grid-cols-4">
              {months.map((m) => {
                const isActiveMonth = m.month === selectedMonth;
                const fillPercent = Math.round(m.averageRatio * 100);
                const barColor =
                  fillPercent >= 75
                    ? tokens.levels[4]
                    : fillPercent >= 40
                    ? tokens.levels[3]
                    : fillPercent >= 15
                    ? tokens.levels[2]
                    : fillPercent > 0
                    ? tokens.levels[1]
                    : 'transparent';

                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => onJumpToMonth(year, m.month)}
                    className={`group flex cursor-pointer flex-col items-start rounded-2xl p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                      isActiveMonth
                        ? 'bg-[#f2f4f2] dark:bg-[#1e2622]'
                        : 'hover:bg-[#f7f8f7] dark:hover:bg-[#1a211d]'
                    }`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  >
                    <div className="flex w-full items-baseline justify-between gap-2">
                      <span className="font-display text-[14px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                        {m.label}
                      </span>
                      <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-[#64736a] dark:text-[#8fa096]">
                        {m.activeDays} of {m.daysInMonth} days
                      </span>
                    </div>

                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#ebeeeb] dark:bg-[#232c27]">
                      <div
                        className="h-full rounded-full transition-all duration-300 ease-out"
                        style={{
                          width: `${fillPercent}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>

                    <span className="mt-2 font-mono text-[11px] tabular-nums text-[#75847b] dark:text-[#86978d]">
                      {m.completedTasks} {m.completedTasks === 1 ? 'task' : 'tasks'} done
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
