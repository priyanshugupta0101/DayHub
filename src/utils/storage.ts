import { AppSettings, TasksByDate, ThemeId } from '../types';
import { ALLOWED_THEME_IDS, DEFAULT_THEME_ID } from '../config/themes';
import { getDefaultDateKey, LAUNCH_YEAR } from './date';

const TASKS_STORAGE_KEY = 'dayhub.tasks.v1';
const SETTINGS_STORAGE_KEY = 'dayhub.settings.v2';

export function getDefaultSettings(): AppSettings {
  const defaultDate = getDefaultDateKey();
  const year = Number(defaultDate.slice(0, 4)) || LAUNCH_YEAR;
  return {
    themeId: DEFAULT_THEME_ID,
    darkMode: true,
    selectedYear: year,
    selectedDate: defaultDate,
  };
}

export function loadTasks(): TasksByDate {
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: TasksByDate = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(value)) {
        clean[key] = value
          .filter(
            (item) =>
              item &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.text === 'string' &&
              typeof item.completed === 'boolean'
          )
          .map((item) => ({
            id: item.id,
            text: item.text,
            completed: item.completed,
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          }));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveTasks(tasks: TasksByDate): void {
  try {
    window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  const fallback = getDefaultSettings();
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const themeId: ThemeId =
      parsed.themeId && ALLOWED_THEME_IDS.includes(parsed.themeId)
        ? parsed.themeId
        : fallback.themeId;
    const darkMode = typeof parsed.darkMode === 'boolean' ? parsed.darkMode : fallback.darkMode;
    const selectedYear =
      typeof parsed.selectedYear === 'number' && parsed.selectedYear >= 2020 && parsed.selectedYear <= 2035
        ? parsed.selectedYear
        : fallback.selectedYear;
    const selectedDate =
      typeof parsed.selectedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.selectedDate)
        ? parsed.selectedDate
        : fallback.selectedDate;
    return { themeId, darkMode, selectedYear, selectedDate };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportBackupJson(tasks: TasksByDate, settings: AppSettings): string {
  return JSON.stringify(
    {
      app: 'DayMit',
      version: 1,
      exportedAt: new Date().toISOString(),
      themeId: settings.themeId,
      tasksByDate: tasks,
    },
    null,
    2
  );
}

export function parseBackupJson(raw: string): {
  tasksByDate: TasksByDate;
  themeId?: ThemeId;
} | null {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const source = parsed.tasksByDate && typeof parsed.tasksByDate === 'object'
      ? parsed.tasksByDate
      : parsed;

    const clean: TasksByDate = {};
    for (const [key, value] of Object.entries(source)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Array.isArray(value)) {
        clean[key] = value
          .filter(
            (item) =>
              item &&
              typeof item === 'object' &&
              typeof item.text === 'string' &&
              typeof item.completed === 'boolean'
          )
          .map((item, idx) => ({
            id: typeof item.id === 'string' ? item.id : `${key}-${idx}-${Date.now()}`,
            text: String(item.text).trim().slice(0, 240),
            completed: Boolean(item.completed),
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          }))
          .filter((item) => item.text.length > 0);
      }
    }

    const themeId =
      parsed.themeId && ALLOWED_THEME_IDS.includes(parsed.themeId)
        ? (parsed.themeId as ThemeId)
        : undefined;
    return { tasksByDate: clean, themeId };
  } catch {
    return null;
  }
}
