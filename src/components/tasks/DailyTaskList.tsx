import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  Pencil,
  Trash2,
  X,
  ArrowRightCircle,
} from 'lucide-react';
import { DayStats, TaskItem, ThemeId } from '../../types';
import { getThemeTokens } from '../../config/themes';
import {
  LAUNCH_DATE_KEY,
  LEVEL_DESCRIPTIONS,
  addDays,
  formatCompactDate,
  formatLongDate,
  getDefaultDateKey,
  isBeforeLaunchDate,
} from '../../utils/date';

type FilterMode = 'all' | 'active' | 'completed';

interface DailyTaskListProps {
  dateKey: string;
  tasks: TaskItem[];
  dayStats: DayStats;
  previousDayUnfinishedCount: number;
  previousDateKey: string;
  themeId: ThemeId;
  darkMode: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onSelectDate: (dateKey: string) => void;
  onAddTask: (text: string) => void;
  onToggleTask: (taskId: string) => void;
  onUpdateTask: (taskId: string, text: string) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleAll: (complete: boolean) => void;
  onCarryOver: () => void;
  onRequestClearDay: () => void;
}

const SHADE_NAMES = ['Blank', 'Light tint', 'Soft tint', 'Rich tint', 'Darkest shade'];

export const DailyTaskList: React.FC<DailyTaskListProps> = ({
  dateKey,
  tasks,
  dayStats,
  previousDayUnfinishedCount,
  previousDateKey,
  themeId,
  darkMode,
  inputRef,
  onSelectDate,
  onAddTask,
  onToggleTask,
  onUpdateTask,
  onDeleteTask,
  onToggleAll,
  onCarryOver,
  onRequestClearDay,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);
  const [newText, setNewText] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [justCheckedId, setJustCheckedId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setFilter('all');
    setEditingId(null);
  }, [dateKey]);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;
    onAddTask(trimmed);
    setNewText('');
    if (filter === 'completed') setFilter('all');
  };

  const handleToggle = (taskId: string, currentlyCompleted: boolean) => {
    onToggleTask(taskId);
    if (!currentlyCompleted) {
      setJustCheckedId(taskId);
      window.setTimeout(() => {
        setJustCheckedId((prev) => (prev === taskId ? null : prev));
      }, 240);
    }
  };

  const startEdit = (task: TaskItem) => {
    setEditingId(task.id);
    setEditingText(task.text);
  };

  const commitEdit = () => {
    if (!editingId) return;
    const trimmed = editingText.trim();
    if (trimmed) {
      onUpdateTask(editingId, trimmed);
    }
    setEditingId(null);
    setEditingText('');
  };

  const defaultKey = getDefaultDateKey();
  const isAtLaunchStart = dateKey <= LAUNCH_DATE_KEY;
  const dateTag = dateKey === defaultKey ? 'Today' : null;

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'completed') return task.completed;
    return true;
  });

  const remainingCount = dayStats.total - dayStats.completed;
  const allDone = dayStats.total > 0 && remainingCount === 0;

  return (
    <section
      id="daily-tasks"
      aria-label="Daily task list"
      className="scroll-mt-24"
    >
      <div className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors sm:p-7 dark:border-white/[0.08] dark:bg-[#151b18] dark:shadow-none">
        {/* Top row: Selected date + day switcher */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            {/* Live preview square matching this exact day's grid box */}
            <div
              title={LEVEL_DESCRIPTIONS[dayStats.level]}
              className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] border transition-colors duration-200"
              style={{
                backgroundColor: tokens.levels[dayStats.level],
                borderColor: tokens.levelBorders[dayStats.level],
              }}
            >
              {allDone ? (
                <Check
                  size={20}
                  strokeWidth={2.5}
                  style={{ color: darkMode ? '#0b1c12' : '#ffffff' }}
                />
              ) : (
                <span
                  className="font-mono text-[12px] font-semibold tabular-nums"
                  style={{
                    color:
                      dayStats.level >= 3 && !darkMode
                        ? '#ffffff'
                        : dayStats.level >= 2 && darkMode
                        ? '#081c10'
                        : dayStats.level === 1 && darkMode
                        ? '#eef2ef'
                        : darkMode
                        ? '#cfd9d3'
                        : '#36443c',
                  }}
                >
                  {dayStats.total === 0 ? '0' : `${dayStats.percent}%`}
                </span>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h2 className="font-display text-[20px] font-bold tracking-tight text-[#17201b] dark:text-[#eef2ef]">
                  {formatLongDate(dateKey)}
                </h2>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-[#64736a] dark:text-[#93a49a]">
                {dateTag && (
                  <>
                    <span className="font-medium" style={{ color: tokens.accentText }}>
                      {dateTag}
                    </span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span className="font-mono tabular-nums">
                  {dayStats.completed} of {dayStats.total}{' '}
                  {dayStats.total === 1 ? 'task' : 'tasks'} done
                </span>
                <span aria-hidden="true">·</span>
                <span>{SHADE_NAMES[dayStats.level]}</span>
              </div>
            </div>
          </div>

          {/* Date stepper controls */}
          <div className="flex shrink-0 items-center gap-1.5 self-start">
            <button
              type="button"
              disabled={isAtLaunchStart}
              onClick={() => {
                const prev = addDays(dateKey, -1);
                if (!isBeforeLaunchDate(prev)) onSelectDate(prev);
              }}
              aria-label="Previous day"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#526058] transition-colors hover:bg-[#f4f6f4] hover:text-[#17201b] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white disabled:hover:text-[#526058] focus-visible:outline-none focus-visible:ring-2 dark:border-white/[0.1] dark:bg-[#1e2622] dark:text-[#a8b8ae] dark:hover:bg-[#26312b] dark:hover:text-[#eef2ef] dark:disabled:hover:bg-[#1e2622] dark:disabled:hover:text-[#a8b8ae]"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(defaultKey)}
              className="h-9 cursor-pointer whitespace-nowrap rounded-xl border border-black/[0.08] bg-white px-3 text-xs font-semibold text-[#17201b] transition-colors hover:bg-[#f4f6f4] focus-visible:outline-none focus-visible:ring-2 dark:border-white/[0.1] dark:bg-[#1e2622] dark:text-[#eef2ef] dark:hover:bg-[#26312b]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(addDays(dateKey, 1))}
              aria-label="Next day"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#526058] transition-colors hover:bg-[#f4f6f4] hover:text-[#17201b] focus-visible:outline-none focus-visible:ring-2 dark:border-white/[0.1] dark:bg-[#1e2622] dark:text-[#a8b8ae] dark:hover:bg-[#26312b] dark:hover:text-[#eef2ef]"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Progress bar with clear visibility in both dark and light modes */}
        <div className="mt-5">
          <div className="h-3 w-full overflow-hidden rounded-full border border-black/[0.05] bg-[#e6ebe6] dark:border-white/[0.08] dark:bg-[#232d27]">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${dayStats.total === 0 ? 0 : dayStats.percent}%`,
                backgroundColor:
                  dayStats.level === 0
                    ? 'transparent'
                    : dayStats.level === 1 && darkMode
                    ? tokens.levels[2]
                    : tokens.levels[dayStats.level],
              }}
            />
          </div>
          {allDone && (
            <p
              className="mt-2.5 text-[13px] font-medium"
              style={{ color: tokens.accentText }}
            >
              Every task for {formatCompactDate(dateKey)} is complete — this day earned its darkest square.
            </p>
          )}
        </div>

        {/* Add new task form */}
        <form onSubmit={handleSubmit} className="mt-5 flex items-center gap-2.5">
          <input
            ref={inputRef}
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder={`Add a task for ${formatCompactDate(dateKey)}...`}
            maxLength={200}
            aria-label={`Add a task for ${formatLongDate(dateKey)}`}
            className="h-12 min-w-0 flex-1 rounded-2xl border border-black/[0.09] bg-[#f8f9f8] px-4 text-[15px] text-[#17201b] placeholder:text-[#829188] transition-colors focus:border-transparent focus:bg-white focus:outline-none focus:ring-2 dark:border-white/[0.1] dark:bg-[#1d2420] dark:text-[#eef2ef] dark:placeholder:text-[#6f8076] dark:focus:bg-[#222b26]"
            style={{ ['--tw-ring-color' as string]: tokens.ring }}
          />
          <button
            type="submit"
            disabled={!newText.trim()}
            className="flex h-12 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl px-5 text-sm font-semibold transition-all duration-150 hover:opacity-92 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{
              backgroundColor: tokens.accent,
              color: tokens.onAccent,
              ['--tw-ring-color' as string]: tokens.ring,
            }}
          >
            <Plus size={17} strokeWidth={2.25} />
            <span>Add</span>
          </button>
        </form>

        {/* Optional carryover prompt when switching to a fresh blank day after unfinished tasks */}
        {tasks.length === 0 && !isBeforeLaunchDate(previousDateKey) && previousDayUnfinishedCount > 0 && (
          <div className="mt-3.5 flex items-center justify-between gap-3 rounded-2xl bg-[#f4f6f4] px-4 py-3 text-[13px] dark:bg-[#1c2420]">
            <span className="text-[#526058] dark:text-[#a8b8ae]">
              {previousDayUnfinishedCount} unfinished{' '}
              {previousDayUnfinishedCount === 1 ? 'task' : 'tasks'} left on{' '}
              {formatCompactDate(previousDateKey)}.
            </span>
            <button
              type="button"
              onClick={onCarryOver}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap font-semibold transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 rounded-md"
              style={{ color: tokens.accentText }}
            >
              <ArrowRightCircle size={15} />
              <span>Copy to {formatCompactDate(dateKey)}</span>
            </button>
          </div>
        )}

        {/* Task list toolbar (filters + quick actions) */}
        {tasks.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-3.5 dark:border-white/[0.07]">
            <div
              role="group"
              aria-label="Filter daily tasks"
              className="flex items-center gap-1 rounded-xl bg-[#f2f4f2] p-1 dark:bg-[#1e2622]"
            >
              {(
                [
                  { id: 'all', label: `All (${dayStats.total})` },
                  { id: 'active', label: `Remaining (${remainingCount})` },
                  { id: 'completed', label: `Done (${dayStats.completed})` },
                ] as { id: FilterMode; label: string }[]
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    aria-pressed={active}
                    className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-medium tabular-nums transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 ${
                      active
                        ? 'bg-white text-[#17201b] shadow-[0_1px_2px_rgba(15,23,42,0.08)] dark:bg-[#2a352f] dark:text-[#eef2ef]'
                        : 'text-[#64736a] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:text-[#eef2ef]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4 text-xs font-medium">
              <button
                type="button"
                onClick={() => onToggleAll(!allDone)}
                className="cursor-pointer whitespace-nowrap text-[#526058] transition-colors hover:text-[#17201b] focus-visible:outline-none focus-visible:ring-2 rounded-sm dark:text-[#a1b0a7] dark:hover:text-[#eef2ef]"
              >
                {allDone ? 'Uncheck all' : 'Mark all done'}
              </button>
              <button
                type="button"
                onClick={onRequestClearDay}
                className="cursor-pointer whitespace-nowrap text-[#6e7d74] transition-colors hover:text-[#b42318] focus-visible:outline-none focus-visible:ring-2 rounded-sm dark:text-[#8d9e94] dark:hover:text-[#f87171]"
              >
                Clear day
              </button>
            </div>
          </div>
        )}

        {/* Task rows or calm empty state */}
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center sm:py-12">
            {/* Cute quiet geometric SVG motif of blank curved squares waiting to be colored */}
            <svg
              width="72"
              height="44"
              viewBox="0 0 72 44"
              fill="none"
              aria-hidden="true"
              className="mb-4"
            >
              <rect
                x="4"
                y="14"
                width="16"
                height="16"
                rx="5"
                fill={tokens.levels[0]}
                stroke={tokens.levelBorders[0]}
                strokeWidth="1.2"
              />
              <rect
                x="25"
                y="8"
                width="20"
                height="20"
                rx="6"
                fill={tokens.levels[1]}
                stroke={tokens.levelBorders[1]}
                strokeWidth="1.2"
              />
              <rect
                x="50"
                y="14"
                width="18"
                height="18"
                rx="5.5"
                fill={tokens.levels[2]}
                stroke={tokens.levelBorders[2]}
                strokeWidth="1.2"
              />
            </svg>

            <h3 className="font-display text-[17px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
              This square is blank right now
            </h3>
            <p className="mt-1.5 max-w-[44ch] text-sm leading-relaxed text-[#64736a] dark:text-[#93a49a]">
              Add tasks you want to finish on {formatCompactDate(dateKey)}. Checking them off fills this day’s box on the grid above.
            </p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#64736a] dark:text-[#93a49a]">
            {filter === 'active'
              ? 'No remaining tasks — nice work.'
              : 'No completed tasks yet today.'}
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-black/[0.045] dark:divide-white/[0.06]">
            {filteredTasks.map((task) => {
              const isEditing = editingId === task.id;
              const isPopping = justCheckedId === task.id;

              return (
                <li
                  key={task.id}
                  className="group flex min-h-[54px] items-center gap-3 rounded-xl px-1.5 py-2 transition-colors hover:bg-[#f8f9f8] dark:hover:bg-[#1c231f]"
                >
                  {/* Checkbox with generous touch target */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    aria-label={
                      task.completed
                        ? `Mark "${task.text}" as incomplete`
                        : `Mark "${task.text}" as complete`
                    }
                    onClick={() => handleToggle(task.id, task.completed)}
                    className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 ${
                      isPopping ? 'animate-check-pop' : ''
                    }`}
                  >
                    <span
                      className="flex h-[22px] w-[22px] items-center justify-center rounded-[7px] border-[1.5px] transition-all duration-150"
                      style={{
                        backgroundColor: task.completed
                          ? tokens.accent
                          : 'transparent',
                        borderColor: task.completed
                          ? tokens.accent
                          : darkMode
                          ? 'rgba(238,242,239,0.28)'
                          : 'rgba(23,32,27,0.24)',
                      }}
                    >
                      {task.completed && (
                        <Check
                          size={14}
                          strokeWidth={3}
                          style={{ color: tokens.onAccent }}
                        />
                      )}
                    </span>
                  </button>

                  {/* Task text or inline editor */}
                  {isEditing ? (
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <input
                        ref={editInputRef}
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        maxLength={200}
                        className="h-9 min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-3 text-[15px] text-[#17201b] focus:outline-none focus:ring-2 dark:border-white/20 dark:bg-[#222b26] dark:text-[#eef2ef]"
                        style={{ ['--tw-ring-color' as string]: tokens.ring }}
                      />
                      <button
                        type="button"
                        onClick={commitEdit}
                        aria-label="Save task edit"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-[#e7ebe7] dark:hover:bg-[#2b3730]"
                        style={{ color: tokens.accentText }}
                      >
                        <Check size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel task edit"
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#64736a] transition-colors hover:bg-[#e7ebe7] dark:text-[#93a49a] dark:hover:bg-[#2b3730]"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span
                        onDoubleClick={() => startEdit(task)}
                        className={`min-w-0 flex-1 cursor-text select-text break-words text-[15px] leading-snug transition-colors ${
                          task.completed
                            ? 'text-[#84928a] line-through decoration-[#84928a]/60 dark:text-[#6f8076]'
                            : 'text-[#17201b] dark:text-[#eef2ef]'
                        }`}
                      >
                        {task.text}
                      </span>

                      <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          aria-label={`Edit "${task.text}"`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#75847b] transition-colors hover:bg-[#e9ede9] hover:text-[#17201b] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 dark:text-[#8fa096] dark:hover:bg-[#28332d] dark:hover:text-[#eef2ef]"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Delete "${task.text}"`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#75847b] transition-colors hover:bg-[#fee4e2] hover:text-[#b42318] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 dark:text-[#8fa096] dark:hover:bg-[#421f1d] dark:hover:text-[#fca5a5]"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
