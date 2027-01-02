import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ArrowUpRight } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  AccountFormValues,
  AppSettings,
  RegisteredUserProfile,
  TaskItem,
  TasksByDate,
  ThemeId,
} from './types';
import { THEMES, getThemeTokens } from './config/themes';
import {
  LAUNCH_YEAR,
  addDays,
  clampToLaunchDate,
  computeDayStats,
  computeYearStats,
  formatCompactDate,
  getDefaultDateKey,
  isBeforeLaunchDate,
} from './utils/date';
import {
  LEGACY_2026_TARGET_DATE_KEY,
  hasLegacy2026Tasks,
  loadSettings,
  loadTasks,
  migrateLegacy2026Tasks,
  saveSettings,
  saveTasks,
} from './utils/storage';
import { ADMIN_EMAIL, auth } from './lib/firebase';
import {
  createRegisteredAccount,
  fetchRegisteredAccount,
  saveDailyTasksForDate,
  subscribeToDailyTasks,
  syncPublicProfileStats,
  updateAccountPreferences,
  updateRegisteredAccountProfile,
  uploadLocalTasksBatch,
} from './services/accountService';
import { Header } from './components/layout/Header';
import { ContributionGrid } from './components/grid/ContributionGrid';
import { DailyTaskList } from './components/tasks/DailyTaskList';
import { MonthlyOverview } from './components/grid/MonthlyOverview';
import { ConfirmModal } from './components/ui/ConfirmModal';
import { Toast } from './components/ui/Toast';
import { AccountModal } from './components/account/AccountModal';
import { AdminUsersModal } from './components/account/AdminUsersModal';
import { AccountPromptModal } from './components/account/AccountPromptModal';
import { InstallPromptModal } from './components/pwa/InstallPromptModal';
import { OfflineIndicator } from './components/pwa/OfflineIndicator';
import { usePWAInstall } from './hooks/usePWAInstall';

const INSTALL_DISMISSED_KEY = 'daymit.install.dismissed.v1';
const INSTALL_DISMISS_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 7;
const ACCOUNT_PROMPT_DISMISSED_KEY = 'daymit.accountPrompt.dismissed.v1';
const ACCOUNT_PROMPT_COOLDOWN_MS = 1000 * 60 * 60 * 24 * 3;

type ModalState = null | 'clear-day';

function generateTaskId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const initialLocalMigrationRef = useRef<ReturnType<typeof migrateLegacy2026Tasks> | null>(null);
  if (initialLocalMigrationRef.current === null) {
    initialLocalMigrationRef.current = migrateLegacy2026Tasks(
      loadTasks(),
      LEGACY_2026_TARGET_DATE_KEY
    );
  }

  const [tasksByDate, setTasksByDate] = useState<TasksByDate>(
    () => initialLocalMigrationRef.current!.nextTasks
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [lastUpdatedDate, setLastUpdatedDate] = useState<string | null>(null);
  const [monthlyOpen, setMonthlyOpen] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Firebase Auth & registered account state
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<RegisteredUserProfile | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [installPromptOpen, setInstallPromptOpen] = useState(false);
  const [accountPromptOpen, setAccountPromptOpen] = useState(false);
  const [installCheckDone, setInstallCheckDone] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const taskInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastSyncedStatsRef = useRef<string>('');
  const initialCloudLoadRef = useRef<boolean>(false);
  const signingUpRef = useRef<boolean>(false);
  const migratingCloudRef = useRef<boolean>(false);
  const activeCalendarDayRef = useRef<string>(getDefaultDateKey());
  const pendingLocalLegacyTasksRef = useRef<TaskItem[] | null>(
    initialLocalMigrationRef.current.legacyItems.length > 0
      ? initialLocalMigrationRef.current.legacyItems
      : null
  );

  const isAdmin = Boolean(
    authUser &&
      authUser.emailVerified &&
      authUser.email?.toLowerCase() === ADMIN_EMAIL
  );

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

  // Auth readiness listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      initialCloudLoadRef.current = false;
      lastSyncedStatsRef.current = '';

      if (!user) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      // Skip premature profile lookup while handleEmailSignUp is committing the new account batch
      if (signingUpRef.current) {
        setAuthReady(true);
        return;
      }

      try {
        const existingProfile = await fetchRegisteredAccount(user.uid);
        setProfile(existingProfile);
        if (existingProfile) {
          setSettings((prev) => ({
            ...prev,
            themeId: existingProfile.themeId,
            darkMode: existingProfile.darkMode,
          }));
        } else {
          // Signed in without a completed profile doc yet — prompt to finish name/college setup
          setAccountModalOpen(true);
        }
      } catch (err) {
        console.error('Failed loading profile:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Notify signed-out/local users once when legacy 2026 tasks were migrated into Jan 2, 2027
  useEffect(() => {
    const initial = initialLocalMigrationRef.current;
    if (authReady && !authUser && initial?.changed && initial.movedCount > 0) {
      showToast(
        `Moved ${initial.movedCount} ${initial.movedCount === 1 ? 'task' : 'tasks'} from 2026 to Jan 2, 2027`
      );
      initialLocalMigrationRef.current = {
        ...initial,
        changed: false,
      };
    }
  }, [authReady, authUser, showToast]);

  // Real-time Firestore listener for daily tasks once registered & authenticated
  const uid = profile?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubscribe = subscribeToDailyTasks(uid, (cloudTasks) => {
      initialCloudLoadRef.current = true;
      const pendingLocal = pendingLocalLegacyTasksRef.current;
      pendingLocalLegacyTasksRef.current = null;

      const cloudHasLegacy = hasLegacy2026Tasks(cloudTasks);
      if (!cloudHasLegacy && (!pendingLocal || pendingLocal.length === 0)) {
        setTasksByDate(cloudTasks);
        return;
      }

      // First merge any cloud 2026-* keys into 2027-01-02
      const cloudMigration = migrateLegacy2026Tasks(cloudTasks, LEGACY_2026_TARGET_DATE_KEY);
      let finalTasks = cloudMigration.nextTasks;
      let totalMoved = cloudMigration.movedCount;
      let totalUpgraded = cloudMigration.upgradedCount;
      let shouldWriteTarget = cloudMigration.changed && (totalMoved > 0 || totalUpgraded > 0);

      // Also merge any device-local legacy 2026 tasks that had not synced before upgrading
      if (pendingLocal && pendingLocal.length > 0) {
        const synthetic: TasksByDate = {
          ...finalTasks,
          '2026-12-31': pendingLocal,
        };
        const localMerge = migrateLegacy2026Tasks(synthetic, LEGACY_2026_TARGET_DATE_KEY);
        finalTasks = localMerge.nextTasks;
        totalMoved += localMerge.movedCount;
        totalUpgraded += localMerge.upgradedCount;
        if (localMerge.movedCount > 0 || localMerge.upgradedCount > 0) {
          shouldWriteTarget = true;
        }
      }

      setTasksByDate(finalTasks);

      if (migratingCloudRef.current) return;
      migratingCloudRef.current = true;

      void (async () => {
        try {
          const targetList = finalTasks[LEGACY_2026_TARGET_DATE_KEY] ?? [];
          if (shouldWriteTarget && targetList.length > 0) {
            await saveDailyTasksForDate(uid, LEGACY_2026_TARGET_DATE_KEY, targetList);
          }
          // Only delete old 2026-* Firestore docs AFTER the 2027-01-02 write succeeds
          if (cloudMigration.migratedKeys.length > 0) {
            await Promise.all(
              cloudMigration.migratedKeys.map((oldKey) =>
                saveDailyTasksForDate(uid, oldKey, [])
              )
            );
          }
          if (totalMoved > 0) {
            showToast(
              `Moved ${totalMoved} ${totalMoved === 1 ? 'task' : 'tasks'} from 2026 to Jan 2, 2027`
            );
          }
        } catch (err) {
          console.error('Legacy 2026 task migration deferred:', err);
        } finally {
          migratingCloudRef.current = false;
        }
      })();
    });
    return () => unsubscribe();
  }, [authReady, uid, showToast]);

  // Persist tasks and settings silently in localStorage (offline/signed-out mirror)
  useEffect(() => {
    saveTasks(tasksByDate);
  }, [tasksByDate]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Sync Tailwind v4 .dark class on <html> and browser status bar theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.darkMode ? '#0e1210' : '#f6f7f6');
    }
  }, [settings.darkMode]);

  // Automatically jump to the new day when reopening an installed app after midnight
  useEffect(() => {
    const syncToCurrentDay = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      const todayKey = getDefaultDateKey();
      if (todayKey !== activeCalendarDayRef.current) {
        activeCalendarDayRef.current = todayKey;
        const year = Number(todayKey.slice(0, 4)) || LAUNCH_YEAR;
        setSettings((prev) => ({
          ...prev,
          selectedDate: todayKey,
          selectedYear: year >= LAUNCH_YEAR && year <= 2028 ? year : LAUNCH_YEAR,
        }));
      }
    };
    document.addEventListener('visibilitychange', syncToCurrentDay);
    window.addEventListener('focus', syncToCurrentDay);
    return () => {
      document.removeEventListener('visibilitychange', syncToCurrentDay);
      window.removeEventListener('focus', syncToCurrentDay);
    };
  }, []);

  // Show non-intrusive Add to Home Screen popup when opening in a browser
  useEffect(() => {
    if (isInstalled) {
      setInstallPromptOpen(false);
      setInstallCheckDone(true);
      return;
    }
    try {
      const saved = Number(window.localStorage.getItem(INSTALL_DISMISSED_KEY) || '0');
      if (saved && Date.now() - saved < INSTALL_DISMISS_COOLDOWN_MS) {
        setInstallCheckDone(true);
        return;
      }
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => {
      setInstallPromptOpen(true);
      setInstallCheckDone(true);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isInstalled]);

  // Show non-intrusive Create Account popup only after install popup is done/dismissed
  useEffect(() => {
    if (!authReady || authUser) {
      setAccountPromptOpen(false);
      return;
    }
    if (!installCheckDone || installPromptOpen || accountModalOpen || adminModalOpen) {
      return;
    }
    try {
      const saved = Number(window.localStorage.getItem(ACCOUNT_PROMPT_DISMISSED_KEY) || '0');
      if (saved && Date.now() - saved < ACCOUNT_PROMPT_COOLDOWN_MS) {
        return;
      }
    } catch {
      // ignore storage errors
    }
    const timer = window.setTimeout(() => {
      setAccountPromptOpen(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [authReady, authUser, installCheckDone, installPromptOpen, accountModalOpen, adminModalOpen]);

  const handleDismissInstallPrompt = useCallback(() => {
    setInstallPromptOpen(false);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleDismissAccountPrompt = useCallback(() => {
    setAccountPromptOpen(false);
    try {
      window.localStorage.setItem(ACCOUNT_PROMPT_DISMISSED_KEY, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleAcceptAccountPrompt = useCallback(() => {
    setAccountPromptOpen(false);
    setAccountModalOpen(true);
  }, []);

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

  const persistDayToCloud = useCallback(
    (dateKey: string, nextTasks: TaskItem[]) => {
      if (!profile?.uid) return;
      void saveDailyTasksForDate(profile.uid, dateKey, nextTasks);
    },
    [profile?.uid]
  );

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

  // Debounced sync of public_profiles leaderboard stats when signed in & changed
  useEffect(() => {
    if (!profile?.uid || !initialCloudLoadRef.current) return;
    const signature = `${yearStats.completedTasks}:${yearStats.activeDays}:${yearStats.currentStreak}:${yearStats.longestStreak}`;
    if (lastSyncedStatsRef.current === signature) return;

    const timer = window.setTimeout(() => {
      lastSyncedStatsRef.current = signature;
      void syncPublicProfileStats(profile.uid, yearStats);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [profile?.uid, yearStats]);

  const previousDateKey = useMemo(
    () => addDays(settings.selectedDate, -1),
    [settings.selectedDate]
  );

  const previousDayUnfinishedCount = useMemo(() => {
    if (isBeforeLaunchDate(previousDateKey)) return 0;
    const prevTasks = tasksByDate[previousDateKey] ?? [];
    return prevTasks.filter((t) => !t.completed).length;
  }, [tasksByDate, previousDateKey]);

  const handleSelectDate = useCallback((dateKey: string) => {
    const safeDate = clampToLaunchDate(dateKey);
    const year = Number(safeDate.slice(0, 4));
    setSettings((prev) => ({
      ...prev,
      selectedDate: safeDate,
      selectedYear: year >= LAUNCH_YEAR && year <= 2028 ? year : LAUNCH_YEAR,
    }));
  }, []);

  const handleChangeTheme = useCallback(
    (themeId: ThemeId) => {
      setSettings((prev) => {
        if (profile?.uid) {
          void updateAccountPreferences(profile.uid, themeId, prev.darkMode);
        }
        return { ...prev, themeId };
      });
      showToast(`Switched theme to ${THEMES[themeId].name}`);
    },
    [profile?.uid, showToast]
  );

  const handleToggleDarkMode = useCallback(() => {
    setSettings((prev) => {
      const nextDark = !prev.darkMode;
      if (profile?.uid) {
        void updateAccountPreferences(profile.uid, prev.themeId, nextDark);
      }
      return { ...prev, darkMode: nextDark };
    });
  }, [profile?.uid]);

  const handleAddTask = useCallback(
    (text: string) => {
      const dateKey = settings.selectedDate;
      const newTask: TaskItem = {
        id: generateTaskId(),
        text,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      setTasksByDate((prev) => {
        const nextList = [...(prev[dateKey] ?? []), newTask];
        persistDayToCloud(dateKey, nextList);
        return {
          ...prev,
          [dateKey]: nextList,
        };
      });
    },
    [settings.selectedDate, persistDayToCloud]
  );

  const handleToggleTask = useCallback(
    (taskId: string) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        const updated = list.map((item) =>
          item.id === taskId ? { ...item, completed: !item.completed } : item
        );
        persistDayToCloud(dateKey, updated);
        return { ...prev, [dateKey]: updated };
      });
      pulseDateCell(dateKey);
    },
    [settings.selectedDate, pulseDateCell, persistDayToCloud]
  );

  const handleUpdateTask = useCallback(
    (taskId: string, text: string) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        const updated = list.map((item) =>
          item.id === taskId ? { ...item, text } : item
        );
        persistDayToCloud(dateKey, updated);
        return { ...prev, [dateKey]: updated };
      });
    },
    [settings.selectedDate, persistDayToCloud]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        const updated = list.filter((item) => item.id !== taskId);
        persistDayToCloud(dateKey, updated);
        if (updated.length === 0) {
          const next = { ...prev };
          delete next[dateKey];
          return next;
        }
        return { ...prev, [dateKey]: updated };
      });
      pulseDateCell(dateKey);
    },
    [settings.selectedDate, pulseDateCell, persistDayToCloud]
  );

  const handleToggleAll = useCallback(
    (complete: boolean) => {
      const dateKey = settings.selectedDate;
      setTasksByDate((prev) => {
        const list = prev[dateKey] ?? [];
        if (list.length === 0) return prev;
        const updated = list.map((item) => ({ ...item, completed: complete }));
        persistDayToCloud(dateKey, updated);
        return {
          ...prev,
          [dateKey]: updated,
        };
      });
      pulseDateCell(dateKey);
      showToast(
        complete
          ? `All tasks for ${formatCompactDate(dateKey)} checked off`
          : `Unchecked all tasks for ${formatCompactDate(dateKey)}`
      );
    },
    [settings.selectedDate, pulseDateCell, showToast, persistDayToCloud]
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

    setTasksByDate((prev) => {
      const nextList = [...(prev[dateKey] ?? []), ...copied];
      persistDayToCloud(dateKey, nextList);
      return {
        ...prev,
        [dateKey]: nextList,
      };
    });
    showToast(
      `Copied ${copied.length} unfinished ${copied.length === 1 ? 'task' : 'tasks'} to ${formatCompactDate(dateKey)}`
    );
  }, [tasksByDate, previousDateKey, settings.selectedDate, showToast, persistDayToCloud]);

  const handleConfirmClearDay = useCallback(() => {
    const dateKey = settings.selectedDate;
    setTasksByDate((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
    persistDayToCloud(dateKey, []);
    setModal(null);
    pulseDateCell(dateKey);
    showToast(`Cleared tasks for ${formatCompactDate(dateKey)}`);
  }, [settings.selectedDate, pulseDateCell, showToast, persistDayToCloud]);

  const handleEmailSignUp = useCallback(
    async (emailAddr: string, pwd: string, values: AccountFormValues) => {
      signingUpRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, emailAddr, pwd);
        await updateProfile(cred.user, { displayName: values.fullName });
        await createRegisteredAccount({
          uid: cred.user.uid,
          email: (cred.user.email || emailAddr).toLowerCase(),
          values,
          themeId: settings.themeId,
          darkMode: settings.darkMode,
          initialStats: yearStats,
        });
        try {
          await uploadLocalTasksBatch(cred.user.uid, tasksByDate);
        } catch (uploadErr) {
          console.error('Initial task sync skipped:', uploadErr);
        }
        const created = await fetchRegisteredAccount(cred.user.uid);
        setProfile(created);
        showToast('Account created & tasks synced');
      } finally {
        signingUpRef.current = false;
      }
    },
    [settings.themeId, settings.darkMode, yearStats, tasksByDate, showToast]
  );

  const handleEmailSignIn = useCallback(
    async (emailAddr: string, pwd: string) => {
      await signInWithEmailAndPassword(auth, emailAddr, pwd);
      showToast('Signed in');
    },
    [showToast]
  );

  const handlePasswordReset = useCallback(async (emailAddr: string) => {
    await sendPasswordResetEmail(auth, emailAddr);
  }, []);

  const handleSaveAccountProfile = useCallback(
    async (values: AccountFormValues, isNew: boolean) => {
      if (!authUser || !authUser.email) {
        throw new Error('Must be signed in to save profile.');
      }

      if (isNew) {
        await createRegisteredAccount({
          uid: authUser.uid,
          email: authUser.email.toLowerCase(),
          values,
          themeId: settings.themeId,
          darkMode: settings.darkMode,
          initialStats: yearStats,
        });
        try {
          await uploadLocalTasksBatch(authUser.uid, tasksByDate);
        } catch (uploadErr) {
          console.error('Initial task sync skipped:', uploadErr);
        }
        const created = await fetchRegisteredAccount(authUser.uid);
        setProfile(created);
        showToast('Account created & tasks synced');
      } else {
        await updateRegisteredAccountProfile(authUser.uid, values);
        const updated = await fetchRegisteredAccount(authUser.uid);
        setProfile(updated);
        showToast('Profile updated');
      }
    },
    [authUser, settings.themeId, settings.darkMode, yearStats, tasksByDate, showToast]
  );

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setAccountModalOpen(false);
    setAdminModalOpen(false);
    showToast('Signed out');
  }, [showToast]);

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

  const handleJumpToMonth = useCallback(
    (year: number, monthIndex: number) => {
      const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
      handleSelectDate(key);
      const el = document.getElementById('daily-tasks');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [handleSelectDate]
  );

  const tokens = useMemo(
    () => getThemeTokens(settings.themeId, settings.darkMode),
    [settings.themeId, settings.darkMode]
  );

  return (
    <div id="top" className="flex min-h-screen flex-col">
      <Header
        themeId={settings.themeId}
        darkMode={settings.darkMode}
        isSignedIn={Boolean(authUser)}
        profile={profile}
        isAdmin={isAdmin}
        isInstalled={isInstalled}
        onChangeTheme={handleChangeTheme}
        onToggleDarkMode={handleToggleDarkMode}
        onOpenAccount={() => setAccountModalOpen(true)}
        onOpenAdminUsers={() => setAdminModalOpen(true)}
        onOpenInstall={() => setInstallPromptOpen(true)}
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
            <a
              href="https://github.com/priyanshugupta0101"
              target="_blank"
              rel="noopener noreferrer"
              className="ml-0.5 inline-flex -rotate-3 items-center gap-1 rounded-lg border px-2.5 py-0.5 font-mono text-[12px] font-bold tracking-tight transition-all duration-150 hover:rotate-0 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor: tokens.accentSoft,
                color: tokens.accentText,
                borderColor: tokens.levelBorders[2],
                ['--tw-ring-color' as string]: tokens.ring,
              }}
            >
              <span>Priyanshu Gupta</span>
              <ArrowUpRight size={14} strokeWidth={2.75} aria-hidden="true" className="shrink-0" />
            </a>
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

      <AccountModal
        open={accountModalOpen}
        authUser={authUser}
        profile={profile}
        isAdmin={isAdmin}
        loadingAuth={!authReady}
        themeId={settings.themeId}
        darkMode={settings.darkMode}
        onClose={() => setAccountModalOpen(false)}
        onEmailSignUp={handleEmailSignUp}
        onEmailSignIn={handleEmailSignIn}
        onPasswordReset={handlePasswordReset}
        onSaveProfile={handleSaveAccountProfile}
        onSignOut={handleSignOut}
        onOpenAdminUsers={() => {
          setAccountModalOpen(false);
          setAdminModalOpen(true);
        }}
      />

      <AdminUsersModal
        open={adminModalOpen && isAdmin}
        themeId={settings.themeId}
        darkMode={settings.darkMode}
        onClose={() => setAdminModalOpen(false)}
      />

      <InstallPromptModal
        open={installPromptOpen && !isInstalled}
        isInstallable={isInstallable}
        isIOS={isIOS}
        themeId={settings.themeId}
        darkMode={settings.darkMode}
        onInstall={install}
        onDismiss={handleDismissInstallPrompt}
      />

      <AccountPromptModal
        open={accountPromptOpen && !installPromptOpen && !accountModalOpen && !authUser}
        themeId={settings.themeId}
        darkMode={settings.darkMode}
        onCreateAccount={handleAcceptAccountPrompt}
        onDismiss={handleDismissAccountPrompt}
      />

      <OfflineIndicator />
      <Toast message={toast} />
      <Analytics />
    </div>
  );
}
