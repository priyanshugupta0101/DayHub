import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AppSettings, TaskItem, TasksByDate, ThemeId } from './types';
import { THEMES, getThemeTokens } from './config/themes';
import {
  addDays,
  computeDayStats,
  computeYearStats,
  formatCompactDate,
} from './utils/date';
import {
  loadSettings,
  loadTasks,
  saveSettings,
  saveTasks,
} from './utils/storage';
import { Header } from './components/layout/Header';
import { ContributionGrid } from './components/grid/ContributionGrid';
import { DailyTaskList } from './components/tasks/DailyTaskList';
import { MonthlyOverview } from './components/grid/MonthlyOverview';
import { ConfirmModal } from './components/ui/ConfirmModal';
import { Toast } from './components/ui/Toast';

type ModalState = null | 'clear-day';

function generateTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [tasksByDate, setTasksByDate] = useState<TasksByDate>(() => loadTasks());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [lastUpdatedDate, setLastUpdatedDate] = useState<string | null>(null);
  const [monthlyOpen, setMonthlyOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<string | null>(null);

  const taskInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  // Persist tasks and settings silently in localStorage
  useEffect(() => {
    saveTasks(tasksByDate);
  }, [tasksByDate]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.darkMode]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const pulseDateCell = useCallback((dateKey: string) => {
    setLastUpdatedDate(dateKey);
    window.setTimeout(() => {
      setLastUpdatedDate((prev) => (prev === dateKey ? null : prev));
    }, 260);
  }, []);

  const activeTasks = useMemo(
    () => tasksByDate[settings.selectedDate] ?? [],
    [tasksByDate, settings.selectedDate]
  );

  const activeDayStats = useMemo(
    () => computeDayStats(activeTasks),
    [activeTasks]
  );

  const yearStats = useMemo(
    () => computeYearStats(tasksByDate, settings.selectedYear),
    [tasksByDate, settings.selectedYear]
  );

  const previousDateKey = useMemo(
    () => addDays(settings.selectedDate, -1),
    [settings.selectedDate]
  );

  const previousDayUnfinishedCount = useMemo(() => {
    const prevTasks = tasksByDate[previousDateKey] ?? [];
    return prevTasks.filter((t) => !t.completed).length;
  }, [tasksByDate, previousDateKey]);

  const handleSelectDate = useCallback((dateKey: string) => {
    const year = Number(dateKey.slice(0, 4));
    setSettings((prev) => ({
      ...prev,
      selectedDate: dateKey,
      selectedYear: year >= 2026 && year <= 2028 ? year : prev.selectedYear,
    }));
  }, []);

  const handleChangeTheme = useCallback(
    (themeId: ThemeId) => {
      setSettings((prev) => ({ ...prev, themeId }));
      showToast(`Switched theme to ${THEMES[themeId].name}`);
    },
    [showToast]
  );

  const handleToggleDarkMode = useCallback(() => {
    setSettings((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const handleAddTask = useCallback(
    (text: string) => {
      const dateKey = settings.selectedDate;
      const newTask: TaskItem = {
        id: generateTaskId(),
        text,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setTasksByDate((prev) => ({
        ...prev,
        [dateKey]: [...(prev[dateKey] ?? []), newTask],
      }));
    },
    [settings.selectedDate]
  );

  const handleToggleTask = useCallback(
    (taskId: string) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        const updated = list.map((item) =>
          item.id === taskId ? { ...item, completed: !item.completed } : item
        );
        return { ...prev, [dateKey]: updated };
      });
      pulseDateCell(dateKey);
    },
    [settings.selectedDate, pulseDateCell]
  );

  const handleUpdateTask = useCallback(
    (taskId: string, text: string) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        const updated = list.map((item) =>
          item.id === taskId ? { ...item, text } : item
        );
        return { ...prev, [dateKey]: updated };
      });
    },
    [settings.selectedDate]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        const updated = list.filter((item) => item.id !== taskId);
        if (updated.length === 0) {
          const next = { ...prev };
          delete next[dateKey];
          return next;
        }
        return { ...prev, [dateKey]: updated };
      });
      pulseDateCell(dateKey);
    },
    [settings.selectedDate, pulseDateCell]
  );

  const handleToggleAll = useCallback(
    (complete: boolean) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        if (list.length === 0) return prev;
        return {
          ...prev,
          [dateKey]: list.map((item) => ({ ...item, completed: complete })),
        };
      });
      pulseDateCell(dateKey);
      showToast(
        complete
          ? `All tasks for ${formatCompactDate(dateKey)} checked off`
          : `Unchecked all tasks for ${formatCompactDate(dateKey)}`
      );
    },
    [settings.selectedDate, pulseDateCell, showToast]
  );

  const handleCarryOver = useCallback(() => {
    const prevTasks = tasksByDate[previousDateKey] ?? [];
    const unfinished = prevTasks.filter((t) => !t.completed);
    if (unfinished.length === 0) return;

    const dateKey = settings.selectedDate;
    const copied: TaskItem[] = unfinished.map((item) => ({
      id: generateTaskId(),
      text: item.text,
      completed: false,
      createdAt: new Date().toISOString(),
    }));

    setTasksByDate((prev) => ({
      ...prev,
      [dateKey]: [...(prev[dateKey] ?? []), ...copied],
    }));
    showToast(
      `Copied ${copied.length} unfinished ${copied.length === 1 ? 'task' : 'tasks'} to ${formatCompactDate(dateKey)}`
    );
  }, [tasksByDate, previousDateKey, settings.selectedDate, showToast]);

  const handleConfirmClearDay = useCallback(() => {
    const dateKey = settings.selectedDate;
    setTasksByDate((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
    setModal(null);
    pulseDateCell(dateKey);
    showToast(`Cleared tasks for ${formatCompactDate(dateKey)}`);
  }, [settings.selectedDate, pulseDateCell, showToast]);

  const handleJumpToSection = useCallback((sectionId: string) => {
    if (sectionId === 'monthly-overview') {
      setMonthlyOpen(true);
    }
    window.requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }, []);

  const handlePrimaryAddAction = useCallback(() => {
    const el = document.getElementById('daily-tasks');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => {
      taskInputRef.current?.focus();
    }, 260);
  }, []);

  const handleJumpToMonth = useCallback((year: number, monthIndex: number) => {
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
    handleSelectDate(key);
    const el = document.getElementById('daily-tasks');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [handleSelectDate]);

  const tokens = useMemo(
    () => getThemeTokens(settings.themeId, settings.darkMode),
    [settings.themeId, settings.darkMode]
  );

  return (
    <div id="top" className="min-h-screen flex flex-col">
      <Header
        themeId={settings.themeId}
        darkMode={settings.darkMode}
        onChangeTheme={handleChangeTheme}
        onToggleDarkMode={handleToggleDarkMode}
        onJumpToSection={handleJumpToSection}
        onPrimaryAction={handlePrimaryAddAction}
      />

      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-5 px-5 pb-16 pt-6 sm:gap-6 sm:px-8 sm:pt-8">
        <ContributionGrid
          year={settings.selectedYear}
          selectedDate={settings.selectedDate}
          tasksByDate={tasksByDate}
          stats={yearStats}
          themeId={settings.themeId}
          darkMode={settings.darkMode}
          lastUpdatedDate={lastUpdatedDate}
          onSelectDate={handleSelectDate}
        />

        <DailyTaskList
          dateKey={settings.selectedDate}
          tasks={activeTasks}
          dayStats={activeDayStats}
          previousDayUnfinishedCount={previousDayUnfinishedCount}
          previousDateKey={previousDateKey}
          themeId={settings.themeId}
          darkMode={settings.darkMode}
          inputRef={taskInputRef}
          onSelectDate={handleSelectDate}
          onAddTask={handleAddTask}
          onToggleTask={handleToggleTask}
          onUpdateTask={handleUpdateTask}
          onDeleteTask={handleDeleteTask}
          onToggleAll={handleToggleAll}
          onCarryOver={handleCarryOver}
          onRequestClearDay={() => setModal('clear-day')}
        />

        <MonthlyOverview
          year={settings.selectedYear}
          selectedDate={settings.selectedDate}
          tasksByDate={tasksByDate}
          themeId={settings.themeId}
          darkMode={settings.darkMode}
          isOpen={monthlyOpen}
          onToggleOpen={() => setMonthlyOpen((prev) => !prev)}
          onJumpToMonth={handleJumpToMonth}
        />
      </main>

      {/* Minimal copyright & creator footer */}
      <footer className="border-t border-black/[0.06] py-7 dark:border-white/[0.07]">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-3 px-5 text-center sm:flex-row sm:px-8 sm:text-left">
          <p className="text-xs font-medium text-[#64736a] dark:text-[#8fa096]">
            © 2026–2027 DayMit. All Rights Reserved.
          </p>

          <p className="flex flex-wrap items-center justify-center gap-1.5 text-[13px] font-bold text-[#17201b] dark:text-[#eef2ef]">
            <span>Made with</span>
            <span aria-label="love" role="img" className="text-[14px] leading-none">
              ❤️
            </span>
            <span>by</span>
            <span
              className="inline-flex items-center rounded-lg border px-2.5 py-0.5 font-mono text-[12px] font-bold tracking-tight transition-colors"
              style={{
                backgroundColor: tokens.accentSoft,
                color: tokens.accentText,
                borderColor: tokens.levelBorders[2],
              }}
            >
              Priyanshu Gupta
            </span>
          </p>
        </div>
      </footer>

      <ConfirmModal
        open={modal === 'clear-day'}
        title={`Clear tasks for ${formatCompactDate(settings.selectedDate)}?`}
        description="This removes every task from the selected day and returns its grid square back to blank."
        confirmLabel="Clear day"
        onConfirm={handleConfirmClearDay}
        onCancel={() => setModal(null)}
      />

      <Toast message={toast} />
      <Analytics />
    </div>
  );
}
