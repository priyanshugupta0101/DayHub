import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { DayStats, TasksByDate, ThemeId, YearStats } from '../../types';
import { getThemeTokens } from '../../config/themes';
import {
  buildYearGrid,
  computeDayStats,
  formatCompactDate,
  getRealTodayKey,
} from '../../utils/date';

interface WidgetsModalProps {
  open: boolean;
  year: number;
  selectedDate: string;
  tasksByDate: TasksByDate;
  dayStats: DayStats;
  yearStats: YearStats;
  themeId: ThemeId;
  darkMode: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
}

const SAMPLE_PATTERN = [
  0, 1, 2, 3, 4, 2, 0,
  1, 3, 4, 4, 2, 1, 2,
  0, 2, 3, 4, 3, 4, 1,
  2, 4, 3, 2, 4, 3, 2,
  1, 2, 4, 4, 3, 2, 3,
  3, 4, 2, 3, 4, 4, 2,
  2, 3, 4, 4, 4, 3, 1,
  0, 2, 3, 4, 2, 3, 4,
  1, 4, 4, 3, 4, 2, 3,
  2, 3, 2, 4, 4, 4, 2,
  3, 4, 3, 2, 3, 4, 4,
  2, 4, 4, 3, 4, 3, 2,
  1, 3, 4, 4, 3, 4, 1,
  3, 2, 4, 3, 4, 4, 3,
  2, 4, 3, 4, 4, 2, 4,
  4, 3, 4, 4, 3, 4, 3,
];

function downloadSvgAsPng(svgEl: SVGSVGElement | null, filename: string, width: number, height: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!svgEl) {
      reject(new Error('Missing widget SVG'));
      return;
    }
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('PNG export failed'));
          return;
        }
        const dlUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = dlUrl;
        link.download = filename;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
        resolve();
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}

export const WidgetsModal: React.FC<WidgetsModalProps> = ({
  open,
  year,
  selectedDate,
  tasksByDate,
  dayStats,
  yearStats,
  themeId,
  darkMode,
  onClose,
  onNotify,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);
  const [previewSample, setPreviewSample] = useState(false);
  const gridSvgRef = useRef<SVGSVGElement>(null);
  const ringSvgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  const weeksSlice = useMemo(() => {
    const allWeeks = buildYearGrid(year);
    const slice = allWeeks.slice(0, 16);
    if (!previewSample) {
      return slice.map((week) =>
        week.cells.map((cell) => {
          if (!cell) return null;
          return computeDayStats(tasksByDate[cell.dateKey]).level;
        })
      );
    }
    return slice.map((_, wIdx) =>
      Array.from({ length: 7 }, (_, dIdx) => SAMPLE_PATTERN[(wIdx * 7 + dIdx) % SAMPLE_PATTERN.length])
    );
  }, [year, tasksByDate, previewSample]);

  if (!open) return null;

  const isToday = selectedDate === getRealTodayKey();
  const dateLabel = isToday ? 'Today' : formatCompactDate(selectedDate);

  const ringCompleted = previewSample ? 5 : dayStats.completed;
  const ringTotal = previewSample ? 10 : dayStats.total;
  const ringRatio = ringTotal > 0 ? Math.min(1, ringCompleted / ringTotal) : 0;
  const ringPercent = Math.round(ringRatio * 100);

  const gridStreak = previewSample ? 18 : yearStats.currentStreak;
  const gridActiveDays = previewSample ? 92 : yearStats.activeDays;

  // Surface colors matching active theme & mode for standalone SVG exports
  const cardBg = darkMode ? '#141a17' : '#ffffff';
  const cardBorder = darkMode ? 'rgba(255,255,255,0.09)' : 'rgba(23,32,27,0.09)';
  const textPrimary = darkMode ? '#eef2ef' : '#17201b';
  const textMuted = darkMode ? '#8fa096' : '#64736a';
  const trackStroke = darkMode ? '#222c26' : '#e8ece8';

  // Ring geometry
  const ringSize = 220;
  const ringCenter = ringSize / 2;
  const ringRadius = 64;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - ringRatio);

  // Grid geometry
  const gridWidth = 360;
  const gridHeight = 196;
  const cellSize = 16;
  const cellGap = 4;
  const gridOffsetX = 22;
  const gridOffsetY = 56;

  const handleSaveGrid = async () => {
    try {
      await downloadSvgAsPng(gridSvgRef.current, `daymit-grid-widget-${year}.png`, gridWidth, gridHeight);
      onNotify('Saved grid widget image');
    } catch {
      onNotify('Could not export widget image');
    }
  };

  const handleSaveRing = async () => {
    try {
      await downloadSvgAsPng(ringSvgRef.current, `daymit-ring-widget-${selectedDate}.png`, ringSize, ringSize);
      onNotify('Saved ring widget image');
    } catch {
      onNotify('Could not export widget image');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="widgets-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/60 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-subtle-rise flex max-h-[calc(100dvh-24px)] w-full max-w-[680px] flex-col overflow-hidden rounded-[22px] border border-black/[0.08] bg-white shadow-2xl sm:max-h-[calc(100dvh-40px)] sm:rounded-[26px] dark:border-white/[0.1] dark:bg-[#151b18]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="shrink-0 border-b border-black/[0.06] px-5 pb-3.5 pt-4 sm:px-6 sm:pt-5 dark:border-white/[0.07]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="widgets-modal-title"
                className="font-display text-[19px] font-bold tracking-tight text-[#17201b] dark:text-[#eef2ef]"
              >
                Widgets
              </h2>
              <p className="mt-0.5 text-xs text-[#64736a] dark:text-[#8fa096]">
                Preview and save your live consistency grid and daily progress ring.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close widgets"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#64736a] transition-colors hover:bg-[#eff2ef] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:bg-[#232d27] dark:hover:text-[#eef2ef]"
            >
              <X size={17} />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Widget data mode"
            className="mt-3.5 inline-grid grid-cols-2 gap-1 rounded-xl bg-[#f2f4f2] p-1 dark:bg-[#1d2521]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!previewSample}
              onClick={() => setPreviewSample(false)}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                !previewSample
                  ? 'bg-white text-[#17201b] shadow-sm dark:bg-[#28332d] dark:text-[#eef2ef]'
                  : 'text-[#64736a] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:text-[#eef2ef]'
              }`}
            >
              Live data
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={previewSample}
              onClick={() => setPreviewSample(true)}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                previewSample
                  ? 'bg-white text-[#17201b] shadow-sm dark:bg-[#28332d] dark:text-[#eef2ef]'
                  : 'text-[#64736a] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:text-[#eef2ef]'
              }`}
            >
              Sample (5/10)
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[1.35fr_1fr]">
            {/* Widget 1: GitHub-style Color Grid */}
            <section className="flex flex-col rounded-2xl border border-black/[0.06] bg-[#f7f8f7] p-4 dark:border-white/[0.07] dark:bg-[#1b221e]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#17201b] dark:text-[#eef2ef]">
                    Consistency Grid
                  </h3>
                  <p className="text-[11px] text-[#64736a] dark:text-[#8fa096]">
                    Color-grid widget · 16 weeks
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveGrid}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/[0.08] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#17201b] transition-colors hover:bg-[#eff2ef] dark:border-white/[0.1] dark:bg-[#242e28] dark:text-[#eef2ef] dark:hover:bg-[#2d3932]"
                >
                  <Download size={12} />
                  <span>Save</span>
                </button>
              </div>

              <div className="flex flex-1 items-center justify-center overflow-hidden rounded-2xl">
                <svg
                  ref={gridSvgRef}
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox={`0 0 ${gridWidth} ${gridHeight}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label="DayMit consistency grid widget"
                >
                  <rect
                    x="1"
                    y="1"
                    width={gridWidth - 2}
                    height={gridHeight - 2}
                    rx="22"
                    fill={cardBg}
                    stroke={cardBorder}
                    strokeWidth="1.5"
                  />
                  {/* Mini logo mark */}
                  <rect x="22" y="20" width="6" height="6" rx="2" fill={tokens.levels[1]} />
                  <rect x="30" y="20" width="6" height="6" rx="2" fill={tokens.levels[2]} />
                  <rect x="22" y="28" width="6" height="6" rx="2" fill={tokens.levels[3]} />
                  <rect x="30" y="28" width="6" height="6" rx="2" fill={tokens.levels[4]} />
                  <text
                    x="44"
                    y="32"
                    fill={textPrimary}
                    fontFamily="Plus Jakarta Sans, DM Sans, sans-serif"
                    fontSize="14"
                    fontWeight="700"
                  >
                    DayMit
                  </text>
                  <text
                    x={gridWidth - 22}
                    y="31"
                    textAnchor="end"
                    fill={textMuted}
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {year}
                  </text>

                  {/* 16×7 rounded tiles */}
                  {weeksSlice.map((col, wIdx) =>
                    col.map((lvl, dIdx) => {
                      const x = gridOffsetX + wIdx * (cellSize + cellGap);
                      const y = gridOffsetY + dIdx * (cellSize + cellGap);
                      if (lvl === null) return null;
                      return (
                        <rect
                          key={`${wIdx}-${dIdx}`}
                          x={x}
                          y={y}
                          width={cellSize}
                          height={cellSize}
                          rx="4.5"
                          fill={tokens.levels[lvl]}
                          stroke={tokens.levelBorders[lvl]}
                          strokeWidth="0.8"
                        />
                      );
                    })
                  )}
                </svg>
              </div>

              <div className="mt-3 flex items-center justify-between font-mono text-[11px] tabular-nums text-[#64736a] dark:text-[#93a49a]">
                <span>Streak: {gridStreak}d</span>
                <span>Active days: {gridActiveDays}</span>
              </div>
            </section>

            {/* Widget 2: Fitness-tracker Circular Completion Ring */}
            <section className="flex flex-col rounded-2xl border border-black/[0.06] bg-[#f7f8f7] p-4 dark:border-white/[0.07] dark:bg-[#1b221e]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#17201b] dark:text-[#eef2ef]">
                    Daily Ring
                  </h3>
                  <p className="text-[11px] text-[#64736a] dark:text-[#8fa096]">
                    {dateLabel} · {ringPercent}% done
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSaveRing}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-black/[0.08] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#17201b] transition-colors hover:bg-[#eff2ef] dark:border-white/[0.1] dark:bg-[#242e28] dark:text-[#eef2ef] dark:hover:bg-[#2d3932]"
                >
                  <Download size={12} />
                  <span>Save</span>
                </button>
              </div>

              <div className="flex flex-1 items-center justify-center overflow-hidden rounded-2xl">
                <svg
                  ref={ringSvgRef}
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox={`0 0 ${ringSize} ${ringSize}`}
                  className="mx-auto h-auto w-full max-w-[210px]"
                  role="img"
                  aria-label={`${ringCompleted} of ${ringTotal} tasks completed`}
                >
                  <rect
                    x="1"
                    y="1"
                    width={ringSize - 2}
                    height={ringSize - 2}
                    rx="30"
                    fill={cardBg}
                    stroke={cardBorder}
                    strokeWidth="1.5"
                  />

                  {/* Subtle background track circle */}
                  <circle
                    cx={ringCenter}
                    cy={ringCenter - 4}
                    r={ringRadius}
                    fill="none"
                    stroke={trackStroke}
                    strokeWidth="14"
                  />

                  {/* Progress arc filled by completed / total ratio */}
                  {ringRatio > 0 && (
                    <circle
                      cx={ringCenter}
                      cy={ringCenter - 4}
                      r={ringRadius}
                      fill="none"
                      stroke={ringRatio >= 1 ? tokens.levels[4] : tokens.accent}
                      strokeWidth="14"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                      transform={`rotate(-90 ${ringCenter} ${ringCenter - 4})`}
                      style={{ transition: 'stroke-dashoffset 320ms ease' }}
                    />
                  )}

                  {/* Center fraction e.g. 5/10 */}
                  <text
                    x={ringCenter}
                    y={ringCenter - 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={textPrimary}
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="28"
                    fontWeight="700"
                  >
                    {ringCompleted}/{ringTotal}
                  </text>
                  <text
                    x={ringCenter}
                    y={ringCenter + 22}
                    textAnchor="middle"
                    fill={textMuted}
                    fontFamily="DM Sans, sans-serif"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {ringTotal === 0 ? 'NO TASKS' : `${ringPercent}% DONE`}
                  </text>

                  {/* Footer label inside widget */}
                  <text
                    x={ringCenter}
                    y={ringSize - 20}
                    textAnchor="middle"
                    fill={textMuted}
                    fontFamily="DM Sans, sans-serif"
                    fontSize="11"
                    fontWeight="600"
                  >
                    DayMit · {dateLabel}
                  </text>
                </svg>
              </div>
            </section>
          </div>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-[#64736a] dark:text-[#8fa096]">
            Live web widgets update automatically as you check off tasks. Save either image to use with your phone&apos;s photo widget app.
          </p>
        </div>
      </div>
    </div>
  );
};
