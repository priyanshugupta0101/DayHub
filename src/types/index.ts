export type ThemeId =
  | 'meadow'
  | 'sakura'
  | 'sky'
  | 'amber'
  | 'lavender'
  | 'slate';

export type IntensityLevel = 0 | 1 | 2 | 3 | 4;

export interface TaskItem {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export type TasksByDate = Record<string, TaskItem[]>;

export interface ThemePalette {
  id: ThemeId;
  name: string;
  description: string;
  light: {
    levels: [string, string, string, string, string];
    levelBorders: [string, string, string, string, string];
    accent: string;
    accentHover: string;
    accentSoft: string;
    accentText: string;
    onAccent: string;
    ring: string;
  };
  dark: {
    levels: [string, string, string, string, string];
    levelBorders: [string, string, string, string, string];
    accent: string;
    accentHover: string;
    accentSoft: string;
    accentText: string;
    onAccent: string;
    ring: string;
  };
}

export interface DayCell {
  dateKey: string;
  date: Date;
  inYear: boolean;
  month: number;
  dayOfMonth: number;
  dayOfWeek: number; // 0 = Sun, 6 = Sat
}

export interface GridWeek {
  weekIndex: number;
  cells: (DayCell | null)[];
  monthLabel?: string;
}

export interface DayStats {
  total: number;
  completed: number;
  ratio: number;
  percent: number;
  level: IntensityLevel;
}

export interface YearStats {
  totalTasks: number;
  completedTasks: number;
  activeDays: number;
  perfectDays: number;
  currentStreak: number;
  longestStreak: number;
  averageCompletion: number;
}

export interface MonthSummary {
  month: number;
  label: string;
  daysInMonth: number;
  activeDays: number;
  perfectDays: number;
  completedTasks: number;
  totalTasks: number;
  averageRatio: number;
}

export interface AppSettings {
  themeId: ThemeId;
  darkMode: boolean;
  selectedYear: number;
  selectedDate: string;
}

export type RoleTrack =
  | 'Student'
  | 'Developer'
  | 'Creator'
  | 'Professional'
  | 'Learner'
  | 'Other';

export type PrimaryFocus =
  | 'Coding'
  | 'Exams'
  | 'Reading'
  | 'Projects'
  | 'Fitness'
  | 'Design'
  | 'General';

export interface RegisteredUserProfile {
  uid: string;
  fullName: string;
  email: string;
  dateOfBirth: string;
  collegeName: string;
  roleTrack: RoleTrack;
  primaryFocus: PrimaryFocus;
  dailyTaskGoal: number;
  targetYear: string;
  profileLabel: string;
  themeId: 'meadow' | 'amber' | 'sky';
  darkMode: boolean;
  registeredAt: Date | null;
  updatedAt: Date | null;
}

export interface AccountFormValues {
  fullName: string;
  dateOfBirth: string;
  collegeName: string;
  roleTrack: RoleTrack;
  primaryFocus: PrimaryFocus;
  dailyTaskGoal: number;
  targetYear: string;
}
