import React, { useEffect, useState } from 'react';
import { Download, Share, X, PlusSquare } from 'lucide-react';
import { ThemeId } from '../../types';
import { getThemeTokens } from '../../config/themes';

interface InstallPromptModalProps {
  open: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  themeId: ThemeId;
  darkMode: boolean;
  onInstall: () => Promise<boolean>;
  onDismiss: () => void;
}

export const InstallPromptModal: React.FC<InstallPromptModalProps> = ({
  open,
  isInstallable,
  isIOS,
  themeId,
  darkMode,
  onInstall,
  onDismiss,
}) => {
  const tokens = getThemeTokens(themeId, darkMode);
  const [showSteps, setShowSteps] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowSteps(false);
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onDismiss]);

  if (!open) return null;

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        const accepted = await onInstall();
        if (accepted) {
          onDismiss();
        }
      } finally {
        setInstalling(false);
      }
      return;
    }
    setShowSteps((prev) => !prev);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="install-prompt-title"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 sm:justify-end sm:p-5"
    >
      <div className="animate-subtle-rise w-full max-w-[380px] rounded-[22px] border border-black/[0.08] bg-white p-4 shadow-[0_18px_48px_rgba(15,23,42,0.18)] dark:border-white/[0.12] dark:bg-[#151b18] dark:shadow-[0_22px_52px_rgba(0,0,0,0.6)]">
        <div className="flex items-start gap-3.5">
          <img
            src="/pwa-192x192.png"
            alt="DayMit app icon"
            width={48}
            height={48}
            className="h-12 w-12 shrink-0 rounded-[14px] border border-black/[0.06] shadow-sm dark:border-white/[0.08]"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h2
                id="install-prompt-title"
                className="font-display text-[15px] font-bold leading-snug tracking-tight text-[#17201b] dark:text-[#eef2ef]"
              >
                Add DayMit to your home screen
              </h2>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss install prompt"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#75847b] transition-colors hover:bg-[#eff2ef] hover:text-[#17201b] dark:hover:bg-[#232d27] dark:hover:text-[#eef2ef]"
              >
                <X size={15} />
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#64736a] dark:text-[#93a49a]">
              Install with the DayMit icon and name for instant full-screen access and offline tracking.
            </p>
          </div>
        </div>

        {showSteps && (
          <div className="mt-3.5 rounded-xl border border-black/[0.06] bg-[#f6f7f6] p-3 text-xs leading-relaxed text-[#526058] dark:border-white/[0.08] dark:bg-[#1b221e] dark:text-[#b2c2b8]">
            {isIOS ? (
              <ol className="flex flex-col gap-2">
                <li className="flex items-center gap-2">
                  <Share size={14} className="shrink-0" style={{ color: tokens.accent }} />
                  <span>
                    1. Tap the <strong>Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <PlusSquare size={14} className="shrink-0" style={{ color: tokens.accent }} />
                  <span>
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="flex flex-col gap-1.5">
                <li>
                  1. Open your browser menu (<strong>⋮</strong> or <strong>Share</strong>).
                </li>
                <li>
                  2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </li>
              </ol>
            )}
          </div>
        )}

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
            onClick={handlePrimaryClick}
            disabled={installing}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-opacity hover:opacity-92 disabled:opacity-55"
            style={{
              backgroundColor: tokens.accent,
              color: tokens.onAccent,
            }}
          >
            <Download size={14} />
            <span>
              {installing
                ? 'Installing...'
                : isInstallable
                ? 'Install'
                : showSteps
                ? 'Hide steps'
                : 'Install'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
