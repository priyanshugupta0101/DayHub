import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { X, RefreshCw, Search } from 'lucide-react';
import { RegisteredUserProfile, ThemeId } from '../../types';
import { getThemeTokens } from '../../config/themes';
import { AdminUserStats, fetchRegisteredUsersDirectory } from '../../services/accountService';

interface AdminUsersModalProps {
  open: boolean;
  themeId: ThemeId;
  darkMode: boolean;
  onClose: () => void;
}

export const AdminUsersModal: React.FC<AdminUsersModalProps> = ({
  open,
  themeId,
  darkMode,
  onClose,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [users, setUsers] = useState<RegisteredUserProfile[]>([]);
  const [statsByUid, setStatsByUid] = useState<Record<string, AdminUserStats>>({});
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await fetchRegisteredUsersDirectory();
      setTotalCount(result.totalCount);
      setUsers(result.users);
      setStatsByUid(result.statsByUid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
        setErrorMsg('Admin access requires signing in with the verified admin email.');
      } else {
        setErrorMsg('Unable to load registered users right now.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadDirectory();
  }, [open, loadDirectory]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.collegeName.toLowerCase().includes(q) ||
        u.roleTrack.toLowerCase().includes(q)
    );
  }, [users, search]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-users-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/60 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-subtle-rise flex max-h-[calc(100dvh-24px)] w-full max-w-[780px] flex-col overflow-hidden rounded-[22px] border border-black/[0.08] bg-white p-4 shadow-2xl sm:max-h-[calc(100dvh-40px)] sm:rounded-[26px] sm:p-6 dark:border-white/[0.1] dark:bg-[#151b18]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="admin-users-title"
              className="font-display text-[20px] font-bold tracking-tight text-[#17201b] dark:text-[#eef2ef]"
            >
              Registered Users
            </h2>
            <p className="mt-1 font-mono text-xs tabular-nums text-[#64736a] dark:text-[#8fa096]">
              Total registered: {loading ? '—' : totalCount}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadDirectory}
              disabled={loading}
              aria-label="Refresh list"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-black/[0.08] text-[#526058] transition-colors hover:bg-[#eff2ef] disabled:opacity-50 dark:border-white/[0.1] dark:text-[#a8b8ae] dark:hover:bg-[#232d27]"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close directory"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#64736a] transition-colors hover:bg-[#eff2ef] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:bg-[#232d27] dark:hover:text-[#eef2ef]"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Search input */}
        <div className="relative mt-4">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#75847b]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, college, or track..."
            className="h-10 w-full rounded-xl border border-black/[0.08] bg-[#f8f9f8] pl-9 pr-3.5 text-sm text-[#17201b] placeholder:text-[#829188] focus:outline-none focus:ring-2 dark:border-white/[0.1] dark:bg-[#1d2420] dark:text-[#eef2ef] dark:placeholder:text-[#6f8076]"
            style={{ ['--tw-ring-color' as string]: tokens.ring }}
          />
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl bg-[#fee4e2] px-3.5 py-2.5 text-xs font-medium text-[#b42318] dark:bg-[#3f1d1b] dark:text-[#fca5a5]">
            {errorMsg}
          </div>
        )}

        {/* Table */}
        <div className="mt-4 flex-1 overflow-auto rounded-2xl border border-black/[0.06] dark:border-white/[0.07]">
          {loading && users.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64736a] dark:text-[#93a49a]">
              Loading registered users...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64736a] dark:text-[#93a49a]">
              {search.trim()
                ? 'No users match your search.'
                : 'No users have registered yet.'}
            </div>
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-black/[0.06] bg-[#f6f7f6] text-[#64736a] dark:border-white/[0.07] dark:bg-[#1a211d] dark:text-[#8fa096]">
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">College</th>
                  <th className="px-4 py-3 text-right font-semibold">Done</th>
                  <th className="px-4 py-3 text-right font-semibold">Active days</th>
                  <th className="px-4 py-3 text-right font-semibold">Streak</th>
                  <th className="px-4 py-3 text-right font-semibold">Goal</th>
                  <th className="px-4 py-3 text-right font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.045] dark:divide-white/[0.055]">
                {filtered.map((user) => {
                  const userStats = statsByUid[user.uid];
                  return (
                    <tr
                      key={user.uid}
                      className="transition-colors hover:bg-[#f8f9f8] dark:hover:bg-[#1b221e]"
                    >
                      <td className="px-4 py-3 font-semibold text-[#17201b] dark:text-[#eef2ef]">
                        {user.fullName}
                      </td>
                      <td className="px-4 py-3 text-[#526058] dark:text-[#a8b8ae]">
                        {user.email}
                      </td>
                      <td className="px-4 py-3 text-[#526058] dark:text-[#a8b8ae]">
                        {user.collegeName}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#17201b] dark:text-[#eef2ef]">
                        {userStats ? userStats.totalCompletedTasks : 0}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#526058] dark:text-[#a8b8ae]">
                        {userStats ? userStats.activeDaysCount : 0}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#526058] dark:text-[#a8b8ae]">
                        {userStats ? `${userStats.currentStreak}d (best ${userStats.bestStreak}d)` : '0d'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#526058] dark:text-[#a8b8ae]">
                        {user.dailyTaskGoal}/d
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#64736a] dark:text-[#8fa096]">
                        {user.registeredAt
                          ? user.registeredAt.toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
