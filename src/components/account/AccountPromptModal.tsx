import React, { useEffect } from 'react';
import { UserPlus, X } from 'lucide-react';
import { ThemeId } from '../../types';
import { getThemeTokens } from '../../config/themes';

interface AccountPromptModalProps {
  open: boolean;
  themeId: ThemeId;
  darkMode: boolean;
  onCreateAccount: () => void;
  onDismiss: () => void;
}

export const AccountPromptModal: React.FC<AccountPromptModalProps> = ({
  open,
  themeId,
  darkMode,
  onCreateAccount,
  onDismiss,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onDismiss]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="account-prompt-title"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 sm:justify-end sm:p-5"
    >
      <div className="animate-subtle-rise w-full max-w-[380px] rounded-[22px] border border-black/[0.08] bg-white p-4 shadow-[0_18px_48px_rgba(15,23,42,0.18)] dark:border-white/[0.12] dark:bg-[#151b18] dark:shadow-[0_22px_52px_rgba(0,0,0,0.6)]">
        <div className="flex items-start gap-3.5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border"
            style={{
              backgroundColor: tokens.accentSoft,
              borderColor: tokens.levelBorders[2],
              color: tokens.accentText,
            }}
            aria-hidden="true"
          >
            <UserPlus size={22} strokeWidth={2.2} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h2
                id="account-prompt-title"
                className="font-display text-[15px] font-bold leading-snug tracking-tight text-[#17201b] dark:text-[#eef2ef]"
              >
                Create your free account
              </h2>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss account prompt"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#75847b] transition-colors hover:bg-[#eff2ef] hover:text-[#17201b] dark:hover:bg-[#232d27] dark:hover:text-[#eef2ef]"
              >
                <X size={15} />
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#64736a] dark:text-[#93a49a]">
              Save your 2027 grid, protect your streaks, and sync tasks across every phone and laptop.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="h-9 cursor-pointer rounded-xl px-3.5 text-xs font-semibold text-[#64736a] transition-colors hover:bg-[#eff2ef] hover:text-[#17201b] dark:text-[#93a49a] dark:hover:bg-[#232d27] dark:hover:text-[#eef2ef]"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={onCreateAccount}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-opacity hover:opacity-92"
            style={{
              backgroundColor: tokens.accent,
              color: tokens.onAccent,
            }}
          >
            <UserPlus size={14} />
            <span>Create account</span>
          </button>
        </div>
      </div>
    </div>
  );
};
