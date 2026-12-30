import React from 'react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-subtle-rise pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-2xl border border-black/[0.08] bg-[#17201b] px-4 py-2.5 text-[13px] font-medium text-white shadow-lg dark:border-white/[0.12] dark:bg-[#eef2ef] dark:text-[#151b18]"
    >
      {message}
    </div>
  );
};
