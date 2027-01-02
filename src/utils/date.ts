import {
  DayCell,
  DayStats,
  GridWeek,
  IntensityLevel,
  MonthSummary,
  TaskItem,
  TasksByDate,
  YearStats,
} from '../types';

export const LAUNCH_YEAR = 2027;
export const LAUNCH_DATE_KEY = '2027-01-01';
export const AVAILABLE_YEARS = [2027, 2028];

export function isBeforeLaunchDate(dateKey: string): boolean {
  return dateKey < LAUNCH_DATE_KEY;
}

export function clampToLaunchDate(dateKey: string): string {
  return isBeforeLaunchDate(dateKey) ? LAUNCH_DATE_KEY : dateKey;
}

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function getRealTodayKey(): string {
  return formatDateKey(new Date());
}

/**
 * Default to Jan 1, 2027 during the pre-launch window so users land directly
 * on the 2027 launch grid; once 2027 begins, default to the real local day.
 */
export function getDefaultDateKey(): string {
  const today = new Date();
  if (today.getFullYear() < LAUNCH_YEAR) {
    return LAUNCH_DATE_KEY;
  }
  return formatDateKey(today);
}

export function addDays(dateKey: string, delta: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return formatDateKey(date);
}

export function formatLongDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${WEEKDAY_LONG[d.getDay()]}, ${MONTH_LONG[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function formatCompactDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
}

export function getIntensityLevel(completed: number, total: number): IntensityLevel {
  if (total <= 0 || completed <= 0) return 0;
  const ratio = completed / total;
  if (ratio >= 1) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

export function computeDayStats(tasks: TaskItem[] | undefined): DayStats {
  const list = tasks ?? [];
  const total = list.length;
  const completed = list.reduce((acc, task) => acc + (task.completed ? 1 : 0), 0);
  const ratio = total > 0 ? completed / total : 0;
  const percent = Math.round(ratio * 100);
  const level = getIntensityLevel(completed, total);
  return { total, completed, ratio, percent, level };
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0, 12, 0, 0, 0).getDate();
}

export function getYearDateKeys(year: number): string[] {
  const keys: string[] = [];
  for (let month = 0; month < 12; month++) {
    const days = getDaysInMonth(year, month);
    const mm = String(month + 1).padStart(2, '0');
    for (let day = 1; day <= days; day++) {
      const dd = String(day).padStart(2, '0');
      keys.push(`${year}-${mm}-${dd}`);
    }
  }
  return keys;
}

export function buildYearGrid(year: number): GridWeek[] {
  const start = new Date(year, 0, 1, 12, 0, 0, 0);
  const end = new Date(year, 11, 31, 12, 0, 0, 0);
  const weeks: GridWeek[] = [];

  const cursor = new Date(start);
  let currentWeek: (DayCell | null)[] = Array(7).fill(null);
  let weekIndex = 0;
  let lastLabeledMonth = -1;

  while (cursor <= end) {
    const dow = cursor.getDay();
    const cell: DayCell = {
      dateKey: formatDateKey(cursor),
      date: new Date(cursor),
      inYear: true,
      month: cursor.getMonth(),
      dayOfMonth: cursor.getDate(),
      dayOfWeek: dow,
    };

    currentWeek[dow] = cell;

    if (dow === 6 || cursor.getTime() === end.getTime()) {
      const firstOfMonth = currentWeek.find(
        (c) => c !== null && c.dayOfMonth === 1
      );
      let monthLabel: string | undefined;
      if (firstOfMonth && firstOfMonth.month !== lastLabeledMonth) {
        monthLabel = MONTH_SHORT[firstOfMonth.month];
        lastLabeledMonth = firstOfMonth.month;
      } else if (weekIndex === 0) {
        const firstDay = currentWeek.find((c) => c !== null);
        if (firstDay) {
          monthLabel = MONTH_SHORT[firstDay.month];
          lastLabeledMonth = firstDay.month;
        }
      }

      weeks.push({ weekIndex, cells: currentWeek, monthLabel });
      currentWeek = Array(7).fill(null);
      weekIndex++;
    }

    cursor.setDate(cursor.getDate() + 1);
  }

  return weeks;
}

export function computeYearStats(tasksByDate: TasksByDate, year: number): YearStats {
  const keys = getYearDateKeys(year);
  let totalTasks = 0;
  let completedTasks = 0;
  let activeDays = 0;
  let perfectDays = 0;
  let ratioSum = 0;
  let longestStreak = 0;
  let running = 0;

  for (const key of keys) {
    const stats = computeDayStats(tasksByDate[key]);
    totalTasks += stats.total;
    completedTasks += stats.completed;
    if (stats.completed > 0) {
      activeDays++;
      ratioSum += stats.ratio;
      running++;
      if (running > longestStreak) longestStreak = running;
      if (stats.level === 4) perfectDays++;
    } else {
      running = 0;
    }
  }

  // Current streak: count backwards from the latest active day or today/launch date
  let currentStreak = 0;
  let lastActiveIndex = -1;
  for (let i = keys.length - 1; i >= 0; i--) {
    if (computeDayStats(tasksByDate[keys[i]]).completed > 0) {
      lastActiveIndex = i;
      break;
    }
  }
  if (lastActiveIndex !== -1) {
    for (let i = lastActiveIndex; i >= 0; i--) {
      if (computeDayStats(tasksByDate[keys[i]]).completed > 0) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  const averageCompletion =
    activeDays > 0 ? Math.round((ratioSum / activeDays) * 100) : 0;

  return {
    totalTasks,
    completedTasks,
    activeDays,
    perfectDays,
    currentStreak,
    longestStreak,
    averageCompletion,
  };
}

export function getMonthlyBreakdown(
  tasksByDate: TasksByDate,
  year: number
): MonthSummary[] {
  return MONTH_SHORT.map((label, month) => {
    const daysInMonth = getDaysInMonth(year, month);
    let activeDays = 0;
    let perfectDays = 0;
    let completedTasks = 0;
    let totalTasks = 0;
    let ratioSum = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const stats = computeDayStats(tasksByDate[key]);
      totalTasks += stats.total;
      completedTasks += stats.completed;
      if (stats.completed > 0) {
        activeDays++;
        ratioSum += stats.ratio;
        if (stats.level === 4) perfectDays++;
      }
    }

    return {
      month,
      label,
      daysInMonth,
      activeDays,
      perfectDays,
      completedTasks,
      totalTasks,
      averageRatio: daysInMonth > 0 ? ratioSum / daysInMonth : 0,
    };
  });
}

export const LEVEL_DESCRIPTIONS: Record<IntensityLevel, string> = {
  0: 'No tasks completed (blank)',
  1: '1% – 25% of daily tasks done',
  2: '26% – 50% of daily tasks done',
  3: '51% – 99% of daily tasks done',
  4: '100% of daily tasks done',
};
