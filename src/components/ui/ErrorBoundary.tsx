import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f6f7f6] p-6 text-[#17201b] dark:bg-[#0e1210] dark:text-[#eef2ef]">
          <div className="w-full max-w-md rounded-[24px] border border-black/[0.08] bg-white p-7 text-center dark:border-white/[0.1] dark:bg-[#151b18]">
            <h1 className="font-display text-xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#64736a] dark:text-[#93a49a]">
              DayMit hit a problem while syncing data. Please reload the page to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-xl bg-[#34b364] px-5 py-2.5 text-sm font-semibold text-[#091f12] transition-opacity hover:opacity-90"
            >
              Reload DayMit
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
