import React, { useMemo, useRef, useState } from 'react';
import {
  DayCell,
  IntensityLevel,
  TasksByDate,
  ThemeId,
  YearStats,
} from '../../types';
import { getThemeTokens } from '../../config/themes';
import {
  LEVEL_DESCRIPTIONS,
  buildYearGrid,
  computeDayStats,
  formatLongDate,
} from '../../utils/date';

interface ContributionGridProps {
  year: number;
  selectedDate: string;
  tasksByDate: TasksByDate;
  stats: YearStats;
  themeId: ThemeId;
  darkMode: boolean;
  lastUpdatedDate: string | null;
  onSelectDate: (dateKey: string) => void;
}

interface HoveredInfo {
  cell: DayCell;
  left: number;
  top: number;
}

export const ContributionGrid: React.FC<ContributionGridProps> = ({
  year,
  selectedDate,
  tasksByDate,
  stats,
  themeId,
  darkMode,
  lastUpdatedDate,
  onSelectDate,
}) => {
  const weeks = useMemo(() => buildYearGrid(year), [year]);
  const tokens = getThemeTokens(themeId, darkMode);

  const cardRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<HoveredInfo | null>(null);
  const [legendHover, setLegendHover] = useState<IntensityLevel | null>(null);

  const handleCellEnter = (
    event: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>,
    cell: DayCell
  ) => {
    const container = cardRef.current;
    if (!container) return;
    const cellRect = event.currentTarget.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const rawLeft = cellRect.left - containerRect.left + cellRect.width / 2;
    const clampedLeft = Math.max(108, Math.min(containerRect.width - 108, rawLeft));
    const top = cellRect.top - containerRect.top - 10;
    setHovered({ cell, left: clampedLeft, top });
  };

  const hoveredStats = hovered ? computeDayStats(tasksByDate[hovered.cell.dateKey]) : null;
  const weekdayLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

  return (
    <section
      id="year-grid"
      aria-label="Yearly consistency grid"
      className="flex scroll-mt-24 flex-col gap-5"
    >
      {/* Box 1: Standalone contribution grid card with bottom hint & Less/More legend */}
      <div
        ref={cardRef}
        className="relative rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors sm:p-7 dark:border-white/[0.08] dark:bg-[#151b18] dark:shadow-none"
      >
        {/* Floating hover tooltip — positioned relative to the card so it never clips */}
        {hovered && hoveredStats && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full rounded-xl border border-black/[0.08] bg-[#17201b] px-3 py-2 text-center shadow-lg transition-opacity duration-100 dark:border-white/[0.12] dark:bg-[#eef2ef]"
            style={{ left: hovered.left, top: hovered.top }}
          >
            <div className="whitespace-nowrap text-[12px] font-semibold text-white dark:text-[#151b18]">
              {hoveredStats.total === 0
                ? 'Blank day — no tasks yet'
                : hoveredStats.completed === 0
                ? `0 of ${hoveredStats.total} tasks completed`
                : `${hoveredStats.completed} of ${hoveredStats.total} tasks done (${hoveredStats.percent}%)`}
            </div>
            <div className="mt-0.5 whitespace-nowrap font-mono text-[11px] text-white/70 dark:text-[#151b18]/70">
              {formatLongDate(hovered.cell.dateKey)}
            </div>
          </div>
        )}

        {/* The 53-week GitHub-style calendar grid */}
        <div className="grid-scroll overflow-x-auto pb-2 pt-1">
          <div className="mx-auto w-fit min-w-full">
            {/* Month labels row */}
            <div className="mb-2 flex items-center pl-[38px]">
              <div className="flex gap-[4px]">
                {weeks.map((week) => (
                  <div
                    key={week.weekIndex}
                    className="relative h-4 w-[14px] shrink-0 overflow-visible"
                  >
                    {week.monthLabel && (
                      <span className="absolute left-0 top-0 whitespace-nowrap font-mono text-[11px] font-medium text-[#64736a] dark:text-[#8e9f95]">
                        {week.monthLabel}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Day rows */}
            <div className="flex items-start gap-2">
              {/* Weekday labels */}
              <div
                aria-hidden="true"
                className="flex w-[30px] shrink-0 flex-col gap-[4px]"
              >
                {weekdayLabels.map((label, idx) => (
                  <div
                    key={idx}
                    className="flex h-[14px] items-center justify-end pr-0.5 font-mono text-[10px] font-medium text-[#75847b] dark:text-[#7c8c82]"
                  >
                    {label}
                  </div>
                ))}
              </div>

              {/* Week columns */}
              <div
                role="grid"
                aria-label={`${year} daily task completion grid`}
                className="flex gap-[4px]"
                onMouseLeave={() => setHovered(null)}
              >
                {weeks.map((week) => (
                  <div
                    key={week.weekIndex}
                    role="row"
                    className="flex flex-col gap-[4px]"
                  >
                    {week.cells.map((cell, dayIdx) => {
                      if (!cell) {
                        return (
                          <div
                            key={`empty-${week.weekIndex}-${dayIdx}`}
                            className="h-[14px] w-[14px] shrink-0"
                            aria-hidden="true"
                          />
                        );
                      }

                      const dayStats = computeDayStats(tasksByDate[cell.dateKey]);
                      const isSelected = cell.dateKey === selectedDate;
                      const isJustUpdated = cell.dateKey === lastUpdatedDate;
                      const bgColor = tokens.levels[dayStats.level];
                      const borderColor = tokens.levelBorders[dayStats.level];

                      return (
                        <button
                          key={cell.dateKey}
                          type="button"
                          role="gridcell"
                          onClick={() => onSelectDate(cell.dateKey)}
                          onMouseEnter={(e) => handleCellEnter(e, cell)}
                          onFocus={(e) => handleCellEnter(e, cell)}
                          onBlur={() => setHovered(null)}
                          aria-label={`${formatLongDate(cell.dateKey)}: ${
                            dayStats.total === 0
                              ? 'blank, no tasks'
                              : `${dayStats.completed} of ${dayStats.total} tasks completed`
                          }`}
                          aria-selected={isSelected}
                          className={`relative h-[14px] w-[14px] shrink-0 cursor-pointer rounded-[4.5px] border transition-transform duration-150 ease-out hover:z-10 hover:scale-[1.24] focus-visible:z-10 focus-visible:scale-[1.24] focus-visible:outline-none ${
                            isJustUpdated ? 'animate-cell-pop' : ''
                          }`}
                          style={{
                            backgroundColor: bgColor,
                            borderColor: isSelected ? tokens.ring : borderColor,
                            boxShadow: isSelected
                              ? `0 0 0 2px ${darkMode ? '#151b18' : '#ffffff'}, 0 0 0 3.5px ${tokens.ring}`
                              : undefined,
                            zIndex: isSelected ? 5 : undefined,
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom legend row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64736a] dark:text-[#93a49a]">
          <span className="transition-colors">
            {legendHover !== null
              ? LEVEL_DESCRIPTIONS[legendHover]
              : `${year} · Click any square to open that day’s to-do list.`}
          </span>

          <div
            className="flex items-center gap-1.5"
            aria-label="Color intensity legend"
          >
            <span className="mr-0.5 text-[11px]">Less</span>
            {([0, 1, 2, 3, 4] as IntensityLevel[]).map((level) => (
              <span
                key={level}
                onMouseEnter={() => setLegendHover(level)}
                onMouseLeave={() => setLegendHover(null)}
                title={LEVEL_DESCRIPTIONS[level]}
                className="h-[13px] w-[13px] rounded-[4px] border transition-transform duration-150 hover:scale-115"
                style={{
                  backgroundColor: tokens.levels[level],
                  borderColor: tokens.levelBorders[level],
                }}
              />
            ))}
            <span className="ml-0.5 text-[11px]">More</span>
          </div>
        </div>
      </div>

      {/* Box 2: Separate stats box directly beneath the grid */}
      <div className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors sm:px-7 sm:py-6 dark:border-white/[0.08] dark:bg-[#151b18] dark:shadow-none">
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          <div>
            <div className="text-xs font-medium text-[#64736a] dark:text-[#8fa096]">
              Current streak
            </div>
            <div className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#17201b] dark:text-[#eef2ef]">
              {stats.currentStreak}
              <span className="ml-1 font-sans text-xs font-normal text-[#64736a] dark:text-[#8fa096]">
                {stats.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#64736a] dark:text-[#8fa096]">
              Best streak
            </div>
            <div className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#17201b] dark:text-[#eef2ef]">
              {stats.longestStreak}
              <span className="ml-1 font-sans text-xs font-normal text-[#64736a] dark:text-[#8fa096]">
                {stats.longestStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#64736a] dark:text-[#8fa096]">
              Full days (100%)
            </div>
            <div className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#17201b] dark:text-[#eef2ef]">
              {stats.perfectDays}
              <span className="ml-1 font-sans text-xs font-normal text-[#64736a] dark:text-[#8fa096]">
                {stats.perfectDays === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#64736a] dark:text-[#8fa096]">
              Avg completion
            </div>
            <div className="mt-1 font-mono text-[22px] font-semibold tabular-nums text-[#17201b] dark:text-[#eef2ef]">
              {stats.averageCompletion}
              <span className="ml-0.5 font-sans text-xs font-normal text-[#64736a] dark:text-[#8fa096]">
                %
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
