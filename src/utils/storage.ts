import { AppSettings, TaskItem, TasksByDate, ThemeId } from '../types';
import { ALLOWED_THEME_IDS, DEFAULT_THEME_ID } from '../config/themes';
import { getDefaultDateKey, LAUNCH_DATE_KEY, LAUNCH_YEAR } from './date';

const TASKS_STORAGE_KEY = 'dayhub.tasks.v1';
const SETTINGS_STORAGE_KEY = 'dayhub.settings.v2';
export const LEGACY_2026_TARGET_DATE_KEY = '2027-01-02';

export interface LegacyMigrationResult {
  nextTasks: TasksByDate;
  migratedKeys: string[];
  legacyItems: TaskItem[];
  movedCount: number;
  upgradedCount: number;
  changed: boolean;
}

export function hasLegacy2026Tasks(tasks: TasksByDate): boolean {
  return Object.keys(tasks).some((key) => key < LAUNCH_DATE_KEY);
}

/**
 * Safely merges any tasks stored on pre-2027 (e.g. 2026 launch-week) date keys
 * into targetDateKey (2027-01-02) without deleting or duplicating tasks.
 * Preserves completion status: if a matching task is completed on either side,
 * it stays completed.
 */
export function migrateLegacy2026Tasks(
  tasks: TasksByDate,
  targetDateKey: string = LEGACY_2026_TARGET_DATE_KEY
): LegacyMigrationResult {
  const legacyKeys = Object.keys(tasks)
    .filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && key < LAUNCH_DATE_KEY)
    .sort();

  if (legacyKeys.length === 0) {
    return {
      nextTasks: tasks,
      migratedKeys: [],
      legacyItems: [],
      movedCount: 0,
      upgradedCount: 0,
      changed: false,
    };
  }

  const nextTasks: TasksByDate = { ...tasks };
  const mergedList: TaskItem[] = (nextTasks[targetDateKey] ?? []).map((t) => ({ ...t }));
  const indexById = new Map<string, number>();
  const indexByText = new Map<string, number>();
  const legacyItems: TaskItem[] = [];

  mergedList.forEach((task, idx) => {
    indexById.set(task.id, idx);
    const norm = task.text.trim().toLowerCase();
    if (norm && !indexByText.has(norm)) {
      indexByText.set(norm, idx);
    }
  });

  let movedCount = 0;
  let upgradedCount = 0;

  for (const key of legacyKeys) {
    const list = nextTasks[key] ?? [];
    for (const item of list) {
      legacyItems.push({ ...item });
      const norm = item.text.trim().toLowerCase();
      const existingIdx = indexById.has(item.id)
        ? indexById.get(item.id)!
        : norm && indexByText.has(norm)
        ? indexByText.get(norm)!
        : -1;

      if (existingIdx !== -1) {
        if (item.completed && !mergedList[existingIdx].completed) {
          mergedList[existingIdx] = {
            ...mergedList[existingIdx],
            completed: true,
          };
          upgradedCount++;
        }
      } else {
        const nextIdx = mergedList.length;
        const copy: TaskItem = { ...item };
        mergedList.push(copy);
        indexById.set(copy.id, nextIdx);
        if (norm) indexByText.set(norm, nextIdx);
        movedCount++;
      }
    }
    delete nextTasks[key];
  }

  if (mergedList.length > 0) {
    nextTasks[targetDateKey] = mergedList;
  }

  return {
    nextTasks,
    migratedKeys: legacyKeys,
    legacyItems,
    movedCount,
    upgradedCount,
    changed: true,
  };
}

export function getDefaultSettings(): AppSettings {
  const defaultDate = getDefaultDateKey();
  const rawYear = Number(defaultDate.slice(0, 4));
  const year = Number.isFinite(rawYear) && rawYear >= LAUNCH_YEAR ? rawYear : LAUNCH_YEAR;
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
    return {
      themeId,
      darkMode,
      selectedYear: fallback.selectedYear,
      selectedDate: fallback.selectedDate,
    };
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
