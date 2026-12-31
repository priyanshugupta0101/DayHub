import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Sun,
  Moon,
  Check,
  Palette,
  ChevronDown,
  UserPlus,
  UserCheck,
  Users,
  LayoutGrid,
  Download,
} from 'lucide-react';
import { RegisteredUserProfile, ThemeId } from '../../types';
import { THEME_LIST, THEMES, getThemeTokens } from '../../config/themes';

interface HeaderProps {
  themeId: ThemeId;
  darkMode: boolean;
  isSignedIn: boolean;
  profile: RegisteredUserProfile | null;
  isAdmin: boolean;
  isInstalled: boolean;
  onChangeTheme: (themeId: ThemeId) => void;
  onToggleDarkMode: () => void;
  onOpenAccount: () => void;
  onOpenAdminUsers: () => void;
  onOpenWidgets: () => void;
  onOpenInstall: () => void;
  onJumpToSection: (sectionId: string) => void;
  onPrimaryAction: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  themeId,
  darkMode,
  isSignedIn,
  profile,
  isAdmin,
  isInstalled,
  onChangeTheme,
  onToggleDarkMode,
  onOpenAccount,
  onOpenAdminUsers,
  onOpenWidgets,
  onOpenInstall,
  onJumpToSection,
  onPrimaryAction,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);
  const currentTheme = THEMES[themeId] ?? THEMES.meadow;
  const [menuOpen, setMenuOpen] = useState(false);
  const [colorDropdownOpen, setColorDropdownOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      setColorDropdownOpen(false);
      return;
    }
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#f6f7f6]/90 backdrop-blur-md transition-colors dark:border-white/[0.07] dark:bg-[#0e1210]/90">
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-4 px-5 sm:gap-8 sm:px-8">
        {/* Zone 1: Single-line brand mark & wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          style={{ ['--tw-ring-color' as string]: tokens.ring }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="2" width="9" height="9" rx="3" fill={tokens.levels[1]} />
            <rect x="13" y="2" width="9" height="9" rx="3" fill={tokens.levels[2]} />
            <rect x="2" y="13" width="9" height="9" rx="3" fill={tokens.levels[3]} />
            <rect x="13" y="13" width="9" height="9" rx="3" fill={tokens.levels[4]} />
          </svg>
          <span className="font-display text-[18px] font-bold tracking-tight text-[#17201b] dark:text-[#eef2ef]">
            DayMit
          </span>
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-sm font-medium text-[#526058] md:flex dark:text-[#a1b0a7]"
        >
          <button
            type="button"
            onClick={() => onJumpToSection('year-grid')}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-sm border-b border-transparent py-1 transition-colors hover:border-current hover:text-[#17201b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:hover:text-[#eef2ef]"
          >
            Year Grid
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('daily-tasks')}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-sm border-b border-transparent py-1 transition-colors hover:border-current hover:text-[#17201b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:hover:text-[#eef2ef]"
          >
            Daily Tasks
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('monthly-overview')}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-sm border-b border-transparent py-1 transition-colors hover:border-current hover:text-[#17201b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:hover:text-[#eef2ef]"
          >
            Monthly
          </button>
        </nav>

        {/* Zone 3: Add Task first, Menu button to the right */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-150 hover:opacity-92 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={{
              backgroundColor: tokens.accent,
              color: tokens.onAccent,
              ['--tw-ring-color' as string]: tokens.ring,
            }}
          >
            Add Task
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Open menu"
              title="Menu"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#526058] transition-colors hover:bg-[#eff2ef] hover:text-[#17201b] focus-visible:outline-none focus-visible:ring-2 dark:border-white/[0.1] dark:bg-[#19201c] dark:text-[#b2c1b8] dark:hover:bg-[#232d27] dark:hover:text-[#eef2ef]"
              style={{ ['--tw-ring-color' as string]: tokens.ring }}
            >
              <Menu size={17} />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Account and appearance menu"
                className="animate-subtle-rise absolute right-0 top-[calc(100%+10px)] z-40 w-[264px] max-w-[calc(100vw-24px)] rounded-[20px] border border-black/[0.08] bg-white p-2.5 shadow-[0_14px_34px_rgba(15,23,42,0.12)] dark:border-white/[0.1] dark:bg-[#171e1a] dark:shadow-[0_18px_42px_rgba(0,0,0,0.55)]"
              >
                {/* Option 1: Account / Create Account */}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenAccount();
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-[#f6f7f6] focus-visible:outline-none focus-visible:ring-2 dark:hover:bg-[#1e2722]"
                >
                  <span className="flex min-w-0 items-center gap-2.5 text-[13px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                    {isSignedIn ? (
                      <UserCheck size={15} style={{ color: tokens.accent }} className="shrink-0" />
                    ) : (
                      <UserPlus size={15} className="shrink-0" />
                    )}
                    <span className="truncate">
                      {profile ? profile.fullName : isSignedIn ? 'Finish account' : 'Create account'}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] font-medium text-[#64736a] dark:text-[#93a49a]">
                    {profile ? 'Profile' : isSignedIn ? 'Setup' : 'Sign in'}
                  </span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdminUsers();
                    }}
                    className="mt-0.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-[#f6f7f6] focus-visible:outline-none focus-visible:ring-2 dark:hover:bg-[#1e2722]"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                      <Users size={15} />
                      <span>Registered users</span>
                    </span>
                    <span className="text-[11px] font-medium text-[#64736a] dark:text-[#93a49a]">
                      Admin
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenWidgets();
                  }}
                  className="mt-0.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-[#f6f7f6] focus-visible:outline-none focus-visible:ring-2 dark:hover:bg-[#1e2722]"
                >
                  <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                    <LayoutGrid size={15} />
                    <span>Widgets</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#64736a] dark:text-[#93a49a]">
                    2 styles
                  </span>
                </button>

                {!isInstalled && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenInstall();
                    }}
                    className="mt-0.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-[#f6f7f6] focus-visible:outline-none focus-visible:ring-2 dark:hover:bg-[#1e2722]"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                      <Download size={15} style={{ color: tokens.accent }} />
                      <span>Install app</span>
                    </span>
                    <span className="text-[11px] font-medium text-[#64736a] dark:text-[#93a49a]">
                      Home screen
                    </span>
                  </button>
                )}

                <div className="my-1.5 border-t border-black/[0.06] dark:border-white/[0.08]" />

                {/* Option 2: Color theme dropdown toggle */}
                <div>
                  <button
                    type="button"
                    aria-expanded={colorDropdownOpen}
                    onClick={() => setColorDropdownOpen((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2.5 transition-colors hover:bg-[#f6f7f6] focus-visible:outline-none focus-visible:ring-2 dark:hover:bg-[#1e2722]"
                  >
                    <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                      <Palette size={15} />
                      <span>Color theme</span>
                    </span>

                    <span className="flex items-center gap-2">
                      <span className="flex items-center gap-1.5 text-xs text-[#64736a] dark:text-[#93a49a]">
                        <span
                          className="h-2.5 w-2.5 rounded-[3.5px]"
                          style={{ backgroundColor: tokens.levels[3] }}
                          aria-hidden="true"
                        />
                        <span>{currentTheme.name}</span>
                      </span>
                      <ChevronDown
                        size={14}
                        className={`text-[#64736a] transition-transform duration-150 dark:text-[#93a49a] ${
                          colorDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {colorDropdownOpen && (
                    <div className="animate-subtle-rise mt-1 flex flex-col gap-0.5 rounded-xl bg-[#f6f7f6] p-1.5 dark:bg-[#121815]">
                      {THEME_LIST.map((palette) => {
                        const preview = darkMode ? palette.dark : palette.light;
                        const isActive = palette.id === themeId;
                        return (
                          <button
                            key={palette.id}
                            type="button"
                            role="menuitemradio"
                            aria-checked={isActive}
                            onClick={() => {
                              onChangeTheme(palette.id);
                              setColorDropdownOpen(false);
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                              isActive
                                ? 'bg-white dark:bg-[#232e28]'
                                : 'hover:bg-white/70 dark:hover:bg-[#1c2520]'
                            }`}
                          >
                            <div className="flex flex-col">
                              <span className="text-[13px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                                {palette.name}
                              </span>
                              <span className="text-[11px] text-[#64736a] dark:text-[#8fa096]">
                                {palette.description}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="flex items-center gap-0.5" aria-hidden="true">
                                {preview.levels.slice(1).map((hex, idx) => (
                                  <span
                                    key={idx}
                                    className="h-3 w-3 rounded-[3.5px]"
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </span>
                              <span className="flex h-4 w-4 items-center justify-center">
                                {isActive && (
                                  <Check
                                    size={14}
                                    strokeWidth={2.5}
                                    style={{ color: preview.accent }}
                                  />
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Divider */}
                <div className="my-1.5 border-t border-black/[0.06] dark:border-white/[0.08]" />

                {/* Option 3: Dark / Light mode toggle */}
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={darkMode}
                  onClick={onToggleDarkMode}
                  className="flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-2.5 transition-colors hover:bg-[#f6f7f6] focus-visible:outline-none focus-visible:ring-2 dark:hover:bg-[#1e2722]"
                >
                  <span className="flex items-center gap-2.5 text-[13px] font-semibold text-[#17201b] dark:text-[#eef2ef]">
                    {darkMode ? <Moon size={15} /> : <Sun size={15} />}
                    <span>Dark mode</span>
                  </span>

                  <span
                    aria-hidden="true"
                    className="relative flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150"
                    style={{
                      backgroundColor: darkMode
                        ? tokens.accent
                        : 'rgba(23, 32, 27, 0.16)',
                    }}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                        darkMode ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
