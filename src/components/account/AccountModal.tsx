import React, { useEffect, useState } from 'react';
import {
  X,
  Eye,
  EyeOff,
  LogOut,
  Users,
  Pencil,
  CheckCircle2,
  Mail,
  ChevronDown,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AccountFormValues,
  PrimaryFocus,
  RegisteredUserProfile,
  RoleTrack,
  ThemeId,
} from '../../types';
import { getThemeTokens } from '../../config/themes';
import {
  PRIMARY_FOCUS_OPTIONS,
  ROLE_TRACK_OPTIONS,
} from '../../services/accountService';

type AuthTab = 'signup' | 'signin';

interface AccountModalProps {
  open: boolean;
  authUser: User | null;
  profile: RegisteredUserProfile | null;
  isAdmin: boolean;
  loadingAuth: boolean;
  themeId: ThemeId;
  darkMode: boolean;
  onClose: () => void;
  onEmailSignUp: (
    email: string,
    password: string,
    values: AccountFormValues
  ) => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  onSendVerification: () => Promise<void>;
  onSaveProfile: (values: AccountFormValues, isNew: boolean) => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenAdminUsers: () => void;
}

function getFriendlyAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return 'Incorrect email or password.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Please choose a stronger password (at least 6 characters).';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not enabled yet in Firebase Console.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'Could not complete that request. Please try again.';
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  authUser,
  profile,
  isAdmin,
  loadingAuth,
  themeId,
  darkMode,
  onClose,
  onEmailSignUp,
  onEmailSignIn,
  onPasswordReset,
  onSendVerification,
  onSaveProfile,
  onSignOut,
  onOpenAdminUsers,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);
  const [tab, setTab] = useState<AuthTab>('signup');
  const [editing, setEditing] = useState(false);
  const [showOptional, setShowOptional] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Account fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [password, setPassword] = useState('');
  const [roleTrack, setRoleTrack] = useState<RoleTrack>('Student');
  const [primaryFocus, setPrimaryFocus] = useState<PrimaryFocus>('Coding');
  const [dailyTaskGoal, setDailyTaskGoal] = useState(5);
  const [targetYear, setTargetYear] = useState('2027');

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setInfoMsg(null);
      setEditing(false);
      setShowOptional(false);
      setShowPassword(false);
      return;
    }
    if (profile) {
      setFullName(profile.fullName);
      setEmail(profile.email);
      setDateOfBirth(profile.dateOfBirth);
      setCollegeName(profile.collegeName);
      setRoleTrack(profile.roleTrack);
      setPrimaryFocus(profile.primaryFocus);
      setDailyTaskGoal(profile.dailyTaskGoal);
      setTargetYear(profile.targetYear);
      setEditing(false);
    } else if (authUser) {
      setFullName(authUser.displayName ?? '');
      setEmail(authUser.email ?? '');
      setDateOfBirth('');
      setCollegeName('');
      setRoleTrack('Student');
      setPrimaryFocus('Coding');
      setDailyTaskGoal(5);
      setTargetYear('2027');
      setEditing(true);
    } else {
      setPassword('');
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [open, profile, authUser]);

  // Prevent background page scroll while modal is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isCompletingProfile = Boolean(authUser && !profile);
  const showProfileForm =
    isCompletingProfile || (Boolean(authUser && profile) && editing);

  const validateDateOfBirth = (dob: string): string | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      return 'Please select your date of birth.';
    }
    const today = new Date().toISOString().slice(0, 10);
    if (dob >= today) {
      return 'Date of birth must be in the past.';
    }
    return null;
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedCollege = collegeName.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    const dobError = validateDateOfBirth(dateOfBirth);
    if (dobError) {
      setErrorMsg(dobError);
      return;
    }
    if (trimmedCollege.length < 2) {
      setErrorMsg('Please enter your college or university name.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await onEmailSignUp(trimmedEmail, password, {
        fullName: trimmedName,
        dateOfBirth,
        collegeName: trimmedCollege,
        roleTrack,
        primaryFocus,
        dailyTaskGoal: Math.max(
          1,
          Math.min(50, Math.round(Number(dailyTaskGoal) || 5))
        ),
        targetYear: targetYear.trim().slice(0, 12),
      });
      setPassword('');
    } catch (error) {
      setErrorMsg(getFriendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Please enter your registered email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await onEmailSignIn(trimmedEmail, password);
      setPassword('');
      onClose();
    } catch (error) {
      setErrorMsg(getFriendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Enter your registered email first, then click Forgot password.');
      return;
    }
    setSubmitting(true);
    try {
      await onPasswordReset(trimmedEmail);
      setInfoMsg('Password reset link sent to your email.');
    } catch (error) {
      setErrorMsg(getFriendlyAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedName = fullName.trim();
    const trimmedCollege = collegeName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const dobError = validateDateOfBirth(dateOfBirth);
    if (dobError) {
      setErrorMsg(dobError);
      return;
    }
    if (trimmedCollege.length < 2) {
      setErrorMsg('Please enter your college or university name.');
      return;
    }

    setSubmitting(true);
    try {
      await onSaveProfile(
        {
          fullName: trimmedName,
          dateOfBirth,
          collegeName: trimmedCollege,
          roleTrack,
          primaryFocus,
          dailyTaskGoal: Math.max(
            1,
            Math.min(50, Math.round(Number(dailyTaskGoal) || 5))
          ),
          targetYear: targetYear.trim().slice(0, 12),
        },
        isCompletingProfile
      );
      setEditing(false);
    } catch {
      setErrorMsg('Could not save your profile right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendVerifyClick = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await onSendVerification();
      setInfoMsg(
        'Verification email sent. Check your inbox and sign back in after verifying.'
      );
    } catch {
      setErrorMsg('Could not send verification email right now.');
    }
  };

  const inputClass =
    'h-10 w-full min-w-0 rounded-xl border border-black/[0.09] bg-[#f8f9f8] px-3 text-sm text-[#17201b] placeholder:text-[#829188] focus:outline-none focus:ring-2 dark:border-white/[0.1] dark:bg-[#1d2420] dark:text-[#eef2ef] dark:placeholder:text-[#6f8076]';
  const labelClass =
    'mb-1 block text-[11px] font-semibold text-[#526058] dark:text-[#a8b8ae]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/60 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="animate-subtle-rise flex max-h-[calc(100dvh-24px)] w-full max-w-[430px] flex-col overflow-hidden rounded-[22px] border border-black/[0.08] bg-white shadow-2xl sm:max-h-[calc(100dvh-40px)] sm:rounded-[26px] dark:border-white/[0.1] dark:bg-[#151b18]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned modal header */}
        <div className="shrink-0 border-b border-black/[0.06] px-5 pb-3.5 pt-4 sm:px-6 sm:pt-5 dark:border-white/[0.07]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="account-modal-title"
                className="font-display text-[18px] font-bold tracking-tight text-[#17201b] sm:text-[19px] dark:text-[#eef2ef]"
              >
                {!authUser
                  ? tab === 'signup'
                    ? 'Create account'
                    : 'Sign in'
                  : isCompletingProfile
                  ? 'Finish account setup'
                  : editing
                  ? 'Edit profile'
                  : 'Your account'}
              </h2>
              <p className="mt-0.5 text-xs text-[#64736a] dark:text-[#8fa096]">
                {!authUser
                  ? tab === 'signup'
                    ? 'Sync your grid and daily tasks across devices.'
                    : 'Sign in with your registered email and password.'
                  : isCompletingProfile
                  ? 'Add your details to complete registration.'
                  : 'Synced in real time to your DayMit account.'}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#64736a] transition-colors hover:bg-[#eff2ef] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:bg-[#232d27] dark:hover:text-[#eef2ef]"
            >
              <X size={17} />
            </button>
          </div>

          {/* Auth tabs inside pinned header when signed out */}
          {!authUser && (
            <div
              role="tablist"
              aria-label="Account mode"
              className="mt-3.5 grid grid-cols-2 gap-1 rounded-xl bg-[#f2f4f2] p-1 dark:bg-[#1d2521]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signup'}
                onClick={() => {
                  setTab('signup');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  tab === 'signup'
                    ? 'bg-white text-[#17201b] shadow-sm dark:bg-[#28332d] dark:text-[#eef2ef]'
                    : 'text-[#64736a] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:text-[#eef2ef]'
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signin'}
                onClick={() => {
                  setTab('signin');
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  tab === 'signin'
                    ? 'bg-white text-[#17201b] shadow-sm dark:bg-[#28332d] dark:text-[#eef2ef]'
                    : 'text-[#64736a] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:text-[#eef2ef]'
                }`}
              >
                Sign in
              </button>
            </div>
          )}
        </div>

        {/* Scrollable modal body — guarantees nothing is ever clipped on phone or short screens */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5">
          {errorMsg && (
            <div className="mb-3.5 rounded-xl bg-[#fee4e2] px-3 py-2 text-xs font-medium text-[#b42318] dark:bg-[#3f1d1b] dark:text-[#fca5a5]">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              className="mb-3.5 rounded-xl px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: tokens.accentSoft,
                color: tokens.accentText,
              }}
            >
              {infoMsg}
            </div>
          )}

          {/* Signed out: Compact Create Account form */}
          {!authUser && tab === 'signup' && (
            <form onSubmit={handleSignUpSubmit} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="signup-name" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priyanshu Gupta"
                    className={inputClass}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                </div>

                <div>
                  <label htmlFor="signup-dob" className={labelClass}>
                    Date of birth
                  </label>
                  <input
                    id="signup-dob"
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className={`${inputClass} font-mono text-[13px]`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className={labelClass}>
                  Email address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                  style={{ ['--tw-ring-color' as string]: tokens.ring }}
                />
              </div>

              <div>
                <label htmlFor="signup-college" className={labelClass}>
                  College / University name
                </label>
                <input
                  id="signup-college"
                  type="text"
                  required
                  maxLength={120}
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="Your college or university"
                  className={inputClass}
                  style={{ ['--tw-ring-color' as string]: tokens.ring }}
                />
              </div>

              <div>
                <label htmlFor="signup-password" className={labelClass}>
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className={`${inputClass} pr-10`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#75847b] hover:text-[#17201b] dark:hover:text-[#eef2ef]"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Optional details collapsed cleanly by default so form fits every viewport */}
              <div className="rounded-xl border border-black/[0.06] bg-[#f6f7f6]/70 dark:border-white/[0.07] dark:bg-[#1a211d]/70">
                <button
                  type="button"
                  onClick={() => setShowOptional((prev) => !prev)}
                  aria-expanded={showOptional}
                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-[11px] font-semibold text-[#64736a] dark:text-[#93a49a]"
                >
                  <span>
                    Optional details ({roleTrack} · {primaryFocus} · {dailyTaskGoal}/day)
                  </span>
                  <ChevronDown
                    size={14}
                    className={`shrink-0 transition-transform duration-150 ${
                      showOptional ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showOptional && (
                  <div className="grid grid-cols-2 gap-2.5 border-t border-black/[0.06] p-3 dark:border-white/[0.07]">
                    <div>
                      <label htmlFor="signup-track" className={labelClass}>
                        Track
                      </label>
                      <select
                        id="signup-track"
                        value={roleTrack}
                        onChange={(e) => setRoleTrack(e.target.value as RoleTrack)}
                        className={inputClass}
                        style={{ ['--tw-ring-color' as string]: tokens.ring }}
                      >
                        {ROLE_TRACK_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="signup-focus" className={labelClass}>
                        Focus
                      </label>
                      <select
                        id="signup-focus"
                        value={primaryFocus}
                        onChange={(e) =>
                          setPrimaryFocus(e.target.value as PrimaryFocus)
                        }
                        className={inputClass}
                        style={{ ['--tw-ring-color' as string]: tokens.ring }}
                      >
                        {PRIMARY_FOCUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="signup-goal" className={labelClass}>
                        Daily task goal
                      </label>
                      <input
                        id="signup-goal"
                        type="number"
                        min={1}
                        max={50}
                        value={dailyTaskGoal}
                        onChange={(e) => setDailyTaskGoal(Number(e.target.value))}
                        className={`${inputClass} font-mono tabular-nums`}
                        style={{ ['--tw-ring-color' as string]: tokens.ring }}
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-year" className={labelClass}>
                        Target year
                      </label>
                      <input
                        id="signup-year"
                        type="text"
                        maxLength={12}
                        value={targetYear}
                        onChange={(e) => setTargetYear(e.target.value)}
                        placeholder="2027"
                        className={`${inputClass} font-mono tabular-nums`}
                        style={{ ['--tw-ring-color' as string]: tokens.ring }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || loadingAuth}
                className="mt-1 h-11 w-full cursor-pointer rounded-xl text-sm font-semibold transition-opacity hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  backgroundColor: tokens.accent,
                  color: tokens.onAccent,
                }}
              >
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>
          )}

          {/* Signed out: Sign In form */}
          {!authUser && tab === 'signin' && (
            <form onSubmit={handleSignInSubmit} className="flex flex-col gap-3.5">
              <div>
                <label htmlFor="signin-email" className={labelClass}>
                  Registered email
                </label>
                <input
                  id="signin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                  style={{ ['--tw-ring-color' as string]: tokens.ring }}
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="signin-password"
                    className="text-[11px] font-semibold text-[#526058] dark:text-[#a8b8ae]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="cursor-pointer text-[11px] font-medium text-[#64736a] hover:underline dark:text-[#93a49a]"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="signin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`${inputClass} pr-10`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#75847b] hover:text-[#17201b] dark:hover:text-[#eef2ef]"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || loadingAuth}
                className="mt-1 h-11 w-full cursor-pointer rounded-xl text-sm font-semibold transition-opacity hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  backgroundColor: tokens.accent,
                  color: tokens.onAccent,
                }}
              >
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          )}

          {/* Signed in: Complete / Edit Profile form */}
          {authUser && showProfileForm && (
            <form onSubmit={handleProfileSave} className="flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-name" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="edit-name"
                    type="text"
                    required
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={inputClass}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                </div>

                <div>
                  <label htmlFor="edit-dob" className={labelClass}>
                    Date of birth
                  </label>
                  <input
                    id="edit-dob"
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className={`${inputClass} font-mono text-[13px]`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-college" className={labelClass}>
                  College / University name
                </label>
                <input
                  id="edit-college"
                  type="text"
                  required
                  maxLength={120}
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  className={inputClass}
                  style={{ ['--tw-ring-color' as string]: tokens.ring }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-track" className={labelClass}>
                    Track
                  </label>
                  <select
                    id="edit-track"
                    value={roleTrack}
                    onChange={(e) => setRoleTrack(e.target.value as RoleTrack)}
                    className={inputClass}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  >
                    {ROLE_TRACK_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-focus" className={labelClass}>
                    Focus
                  </label>
                  <select
                    id="edit-focus"
                    value={primaryFocus}
                    onChange={(e) =>
                      setPrimaryFocus(e.target.value as PrimaryFocus)
                    }
                    className={inputClass}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  >
                    {PRIMARY_FOCUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-goal" className={labelClass}>
                    Daily task goal
                  </label>
                  <input
                    id="edit-goal"
                    type="number"
                    min={1}
                    max={50}
                    value={dailyTaskGoal}
                    onChange={(e) => setDailyTaskGoal(Number(e.target.value))}
                    className={`${inputClass} font-mono tabular-nums`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                </div>
                <div>
                  <label htmlFor="edit-year" className={labelClass}>
                    Target year
                  </label>
                  <input
                    id="edit-year"
                    type="text"
                    maxLength={12}
                    value={targetYear}
                    onChange={(e) => setTargetYear(e.target.value)}
                    placeholder="Optional"
                    className={`${inputClass} font-mono tabular-nums`}
                    style={{ ['--tw-ring-color' as string]: tokens.ring }}
                  />
                </div>
              </div>

              <div className="mt-1 flex items-center justify-end gap-2">
                {!isCompletingProfile ? (
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-[#526058] hover:bg-[#eff2ef] dark:text-[#a8b8ae] dark:hover:bg-[#232d27]"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-[#64736a] hover:bg-[#eff2ef] dark:text-[#93a49a] dark:hover:bg-[#232d27]"
                  >
                    Sign out
                  </button>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-xl px-5 py-2 text-xs font-semibold transition-opacity hover:opacity-92 disabled:opacity-50"
                  style={{
                    backgroundColor: tokens.accent,
                    color: tokens.onAccent,
                  }}
                >
                  {submitting ? 'Saving...' : 'Save profile'}
                </button>
              </div>
            </form>
          )}

          {/* Signed in: Profile summary view */}
          {authUser && profile && !editing && (
            <div className="flex flex-col gap-3.5">
              <div className="rounded-2xl border border-black/[0.06] bg-[#f7f8f7] p-4 dark:border-white/[0.07] dark:bg-[#1b221e]">
                <div className="font-display text-[17px] font-bold text-[#17201b] dark:text-[#eef2ef]">
                  {profile.fullName}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#64736a] dark:text-[#93a49a]">
                  <span className="truncate">{profile.email}</span>
                  {authUser.emailVerified && (
                    <CheckCircle2
                      size={13}
                      className="shrink-0"
                      style={{ color: tokens.accent }}
                    />
                  )}
                </div>

                {!authUser.emailVerified && (
                  <button
                    type="button"
                    onClick={handleSendVerifyClick}
                    className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold underline-offset-2 hover:underline"
                    style={{ color: tokens.accentText }}
                  >
                    <Mail size={12} />
                    <span>Send verification email</span>
                  </button>
                )}

                <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-black/[0.06] pt-3 text-xs dark:border-white/[0.07]">
                  <div className="col-span-2">
                    <span className="text-[#75847b] dark:text-[#86978d]">
                      College
                    </span>
                    <div className="mt-0.5 font-medium text-[#17201b] dark:text-[#eef2ef]">
                      {profile.collegeName}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#75847b] dark:text-[#86978d]">
                      Date of birth
                    </span>
                    <div className="mt-0.5 font-mono font-medium tabular-nums text-[#17201b] dark:text-[#eef2ef]">
                      {profile.dateOfBirth || '—'}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#75847b] dark:text-[#86978d]">
                      Daily goal
                    </span>
                    <div className="mt-0.5 font-mono font-medium tabular-nums text-[#17201b] dark:text-[#eef2ef]">
                      {profile.dailyTaskGoal} tasks / day
                    </div>
                  </div>
                  <div>
                    <span className="text-[#75847b] dark:text-[#86978d]">
                      Track
                    </span>
                    <div className="mt-0.5 font-medium text-[#17201b] dark:text-[#eef2ef]">
                      {profile.roleTrack}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#75847b] dark:text-[#86978d]">
                      Focus
                    </span>
                    <div className="mt-0.5 font-medium text-[#17201b] dark:text-[#eef2ef]">
                      {profile.primaryFocus}
                    </div>
                  </div>
                </div>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdminUsers}
                  className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-black/[0.08] bg-white text-xs font-semibold text-[#17201b] transition-colors hover:bg-[#f2f4f2] dark:border-white/[0.1] dark:bg-[#1e2622] dark:text-[#eef2ef] dark:hover:bg-[#26312b]"
                >
                  <Users size={15} />
                  <span>View registered users directory</span>
                </button>
              )}

              <div className="flex items-center justify-between gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#526058] transition-colors hover:bg-[#eff2ef] dark:text-[#b2c2b8] dark:hover:bg-[#232d27]"
                >
                  <Pencil size={13} />
                  <span>Edit profile</span>
                </button>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#64736a] transition-colors hover:bg-[#fee4e2] hover:text-[#b42318] dark:text-[#93a49a] dark:hover:bg-[#3f1d1b] dark:hover:text-[#fca5a5]"
                >
                  <LogOut size={13} />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
