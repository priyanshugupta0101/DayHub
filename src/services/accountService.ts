import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AccountFormValues,
  PrimaryFocus,
  RegisteredUserProfile,
  RoleTrack,
  TaskItem,
  TasksByDate,
  ThemeId,
  YearStats,
} from '../types';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export const REGISTERED_USERS_COLLECTION = 'registered_users';
export const PUBLIC_PROFILES_COLLECTION = 'public_profiles';
export const USER_DAILY_TASKS_COLLECTION = 'user_daily_tasks';

export const ROLE_TRACK_OPTIONS: RoleTrack[] = [
  'Student',
  'Developer',
  'Creator',
  'Professional',
  'Learner',
  'Other',
];

export const PRIMARY_FOCUS_OPTIONS: PrimaryFocus[] = [
  'Coding',
  'Exams',
  'Reading',
  'Projects',
  'Fitness',
  'Design',
  'General',
];

const ALLOWED_SYNC_THEMES: ReadonlyArray<'meadow' | 'amber' | 'sky'> = [
  'meadow',
  'amber',
  'sky',
];

function sanitizeTheme(themeId: ThemeId): 'meadow' | 'amber' | 'sky' {
  return ALLOWED_SYNC_THEMES.includes(themeId as 'meadow' | 'amber' | 'sky')
    ? (themeId as 'meadow' | 'amber' | 'sky')
    : 'meadow';
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function buildProfileLabel(fullName: string, collegeName: string): string {
  return clampString(`${fullName} — ${collegeName}`, 210);
}

function sanitizeGoal(goal: number): number {
  const num = Number.isFinite(goal) ? Math.round(goal) : 5;
  return Math.max(1, Math.min(50, num));
}

function toDateOrNull(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  return null;
}

function mapRegisteredUser(data: Record<string, unknown>, fallbackUid: string): RegisteredUserProfile {
  return {
    uid: typeof data.uid === 'string' ? data.uid : fallbackUid,
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    email: typeof data.email === 'string' ? data.email : '',
    dateOfBirth: typeof data.dateOfBirth === 'string' ? data.dateOfBirth : '',
    collegeName: typeof data.collegeName === 'string' ? data.collegeName : '',
    roleTrack: ROLE_TRACK_OPTIONS.includes(data.roleTrack as RoleTrack)
      ? (data.roleTrack as RoleTrack)
      : 'Student',
    primaryFocus: PRIMARY_FOCUS_OPTIONS.includes(data.primaryFocus as PrimaryFocus)
      ? (data.primaryFocus as PrimaryFocus)
      : 'General',
    dailyTaskGoal: sanitizeGoal(Number(data.dailyTaskGoal)),
    targetYear: typeof data.targetYear === 'string' ? data.targetYear : '',
    profileLabel: typeof data.profileLabel === 'string' ? data.profileLabel : '',
    themeId: sanitizeTheme((data.themeId as ThemeId) ?? 'meadow'),
    darkMode: typeof data.darkMode === 'boolean' ? data.darkMode : true,
    registeredAt: toDateOrNull(data.registeredAt),
    updatedAt: toDateOrNull(data.updatedAt),
  };
}

function sanitizeTaskList(tasks: TaskItem[]): TaskItem[] {
  return tasks
    .slice(0, 100)
    .map((task) => ({
      id: clampString(task.id, 128),
      text: clampString(task.text, 200),
      completed: Boolean(task.completed),
      createdAt: clampString(task.createdAt || new Date().toISOString(), 64),
    }))
    .filter((task) => task.id.length > 0 && task.text.length > 0);
}

export async function fetchRegisteredAccount(
  uid: string
): Promise<RegisteredUserProfile | null> {
  const path = `${REGISTERED_USERS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, REGISTERED_USERS_COLLECTION, uid));
    if (!snap.exists()) return null;
    return mapRegisteredUser(snap.data() as Record<string, unknown>, uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createRegisteredAccount(params: {
  uid: string;
  email: string;
  values: AccountFormValues;
  themeId: ThemeId;
  darkMode: boolean;
  initialStats: YearStats;
}): Promise<void> {
  const { uid, email, values, themeId, darkMode, initialStats } = params;
  const fullName = clampString(values.fullName, 80);
  const dateOfBirth = clampString(values.dateOfBirth, 10);
  const collegeName = clampString(values.collegeName, 120);
  const targetYear = clampString(values.targetYear, 12);
  const dailyTaskGoal = sanitizeGoal(values.dailyTaskGoal);
  const profileLabel = buildProfileLabel(fullName, collegeName);
  const safeTheme = sanitizeTheme(themeId);
  const safeEmail = clampString(email.toLowerCase(), 160);

  const batch = writeBatch(db);
  const userRef = doc(db, REGISTERED_USERS_COLLECTION, uid);
  const publicRef = doc(db, PUBLIC_PROFILES_COLLECTION, uid);

  batch.set(userRef, {
    uid,
    fullName,
    email: safeEmail,
    dateOfBirth,
    collegeName,
    roleTrack: values.roleTrack,
    primaryFocus: values.primaryFocus,
    dailyTaskGoal,
    targetYear,
    profileLabel,
    themeId: safeTheme,
    darkMode,
    registeredAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(publicRef, {
    uid,
    fullName,
    collegeName,
    roleTrack: values.roleTrack,
    primaryFocus: values.primaryFocus,
    dailyTaskGoal,
    targetYear,
    profileLabel,
    totalCompletedTasks: Math.max(0, Math.round(initialStats.completedTasks)),
    activeDaysCount: Math.max(0, Math.round(initialStats.activeDays)),
    currentStreak: Math.max(0, Math.round(initialStats.currentStreak)),
    bestStreak: Math.max(0, Math.round(initialStats.longestStreak)),
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${REGISTERED_USERS_COLLECTION}/${uid}`);
  }
}

export async function updateRegisteredAccountProfile(
  uid: string,
  values: AccountFormValues
): Promise<void> {
  const fullName = clampString(values.fullName, 80);
  const dateOfBirth = clampString(values.dateOfBirth, 10);
  const collegeName = clampString(values.collegeName, 120);
  const targetYear = clampString(values.targetYear, 12);
  const dailyTaskGoal = sanitizeGoal(values.dailyTaskGoal);
  const profileLabel = buildProfileLabel(fullName, collegeName);

  const batch = writeBatch(db);
  const userRef = doc(db, REGISTERED_USERS_COLLECTION, uid);
  const publicRef = doc(db, PUBLIC_PROFILES_COLLECTION, uid);

  const publicPatch = {
    fullName,
    collegeName,
    roleTrack: values.roleTrack,
    primaryFocus: values.primaryFocus,
    dailyTaskGoal,
    targetYear,
    profileLabel,
    updatedAt: serverTimestamp(),
  };

  batch.update(userRef, {
    ...publicPatch,
    dateOfBirth,
  });
  batch.update(publicRef, publicPatch);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${REGISTERED_USERS_COLLECTION}/${uid}`);
  }
}

export async function updateAccountPreferences(
  uid: string,
  themeId: ThemeId,
  darkMode: boolean
): Promise<void> {
  const path = `${REGISTERED_USERS_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, REGISTERED_USERS_COLLECTION, uid), {
      themeId: sanitizeTheme(themeId),
      darkMode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncPublicProfileStats(
  uid: string,
  stats: YearStats
): Promise<void> {
  const path = `${PUBLIC_PROFILES_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, PUBLIC_PROFILES_COLLECTION, uid), {
      totalCompletedTasks: Math.max(0, Math.round(stats.completedTasks)),
      activeDaysCount: Math.max(0, Math.round(stats.activeDays)),
      currentStreak: Math.max(0, Math.round(stats.currentStreak)),
      bestStreak: Math.max(0, Math.round(stats.longestStreak)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToDailyTasks(
  uid: string,
  onData: (tasksByDate: TasksByDate) => void
): () => void {
  const path = `${USER_DAILY_TASKS_COLLECTION}/${uid}/days`;
  const q = query(
    collection(db, USER_DAILY_TASKS_COLLECTION, uid, 'days'),
    where('ownerUid', '==', uid),
    limit(400)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const result: TasksByDate = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (Array.isArray(data.tasks) && /^\d{4}-\d{2}-\d{2}$/.test(docSnap.id)) {
          result[docSnap.id] = data.tasks.filter(
            (item): item is TaskItem =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.text === 'string' &&
              typeof item.completed === 'boolean'
          );
        }
      });
      onData(result);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveDailyTasksForDate(
  uid: string,
  dateKey: string,
  tasks: TaskItem[]
): Promise<void> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
  const cleanTasks = sanitizeTaskList(tasks);
  const path = `${USER_DAILY_TASKS_COLLECTION}/${uid}/days/${dateKey}`;
  const docRef = doc(db, USER_DAILY_TASKS_COLLECTION, uid, 'days', dateKey);

  try {
    if (cleanTasks.length === 0) {
      await deleteDoc(docRef);
      return;
    }
    const completedCount = cleanTasks.filter((t) => t.completed).length;
    await setDoc(docRef, {
      ownerUid: uid,
      dateKey,
      tasks: cleanTasks,
      completedCount,
      totalCount: cleanTasks.length,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function uploadLocalTasksBatch(
  uid: string,
  localTasks: TasksByDate
): Promise<void> {
  const entries = Object.entries(localTasks).filter(
    ([dateKey, list]) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && list.length > 0
  );
  if (entries.length === 0) return;

  const batch = writeBatch(db);
  for (const [dateKey, list] of entries.slice(0, 400)) {
    const cleanTasks = sanitizeTaskList(list);
    if (cleanTasks.length === 0) continue;
    const completedCount = cleanTasks.filter((t) => t.completed).length;
    const ref = doc(db, USER_DAILY_TASKS_COLLECTION, uid, 'days', dateKey);
    batch.set(ref, {
      ownerUid: uid,
      dateKey,
      tasks: cleanTasks,
      completedCount,
      totalCount: cleanTasks.length,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${USER_DAILY_TASKS_COLLECTION}/${uid}/days`);
  }
}

export interface AdminUserStats {
  totalCompletedTasks: number;
  activeDaysCount: number;
  currentStreak: number;
  bestStreak: number;
}

export async function fetchRegisteredUsersDirectory(): Promise<{
  totalCount: number;
  users: RegisteredUserProfile[];
  statsByUid: Record<string, AdminUserStats>;
}> {
  const path = REGISTERED_USERS_COLLECTION;
  try {
    const collRef = collection(db, REGISTERED_USERS_COLLECTION);
    const listSnap = await getDocs(query(collRef, limit(200)));

    const users: RegisteredUserProfile[] = listSnap.docs
      .map((d) => mapRegisteredUser(d.data() as Record<string, unknown>, d.id))
      .sort((a, b) => {
        const timeA = a.registeredAt ? a.registeredAt.getTime() : 0;
        const timeB = b.registeredAt ? b.registeredAt.getTime() : 0;
        return timeB - timeA;
      });

    const statsByUid: Record<string, AdminUserStats> = {};
    try {
      const publicSnap = await getDocs(
        query(collection(db, PUBLIC_PROFILES_COLLECTION), limit(200))
      );
      publicSnap.forEach((d) => {
        const data = d.data();
        statsByUid[d.id] = {
          totalCompletedTasks:
            typeof data.totalCompletedTasks === 'number' ? data.totalCompletedTasks : 0,
          activeDaysCount:
            typeof data.activeDaysCount === 'number' ? data.activeDaysCount : 0,
          currentStreak:
            typeof data.currentStreak === 'number' ? data.currentStreak : 0,
          bestStreak:
            typeof data.bestStreak === 'number' ? data.bestStreak : 0,
        };
      });
    } catch {
      // Non-fatal: directory still renders even if stats summary query is unavailable
    }

    let totalCount = users.length;
    try {
      const countSnap = await getCountFromServer(collRef);
      totalCount = Math.max(countSnap.data().count, users.length);
    } catch {
      totalCount = users.length;
    }

    return {
      totalCount,
      users,
      statsByUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
