import { Component, ReactNode, useState } from 'react';

interface ErrorBoundaryProps {
  FallbackComponent: ReactNode;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, {
  hasError: boolean;
}> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      // Render fallback UI with the error message
      return this.props.FallbackComponent;
    }
    return this.props.children;
  }
}

export { ErrorBoundary };

// Simple fallback component that displays the error
export function ErrorFallback({ error }: { error: Error }) {
  return (
    <div className="min-h-[100dvh] bg-[#F2F4F2] dark:bg-slate-950 flex w-full items-center justify-center text-center p-8">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-lg max-w-md mx-auto">
        <h2 className="text-2xl font-bold text-cardinal-red-text mb-4">Something went wrong</h2>
        <p className="text-on-surface-muted mb-6">
          An unexpected error occurred. Please try again or refresh the page.
        </p>
        <details className="text-[12px]">
          <summary>Error details</summary>
          <pre className="text-[10px] overflow-x-auto whitespace-pre-wrap text-cardinal-red-text">{error.message}</pre>
        </details>
        <button
          onClick={() => window.location.reload()}
          className="tactile-btn rounded-full bg-feather-green border-b-4 border-feather-green-edge py-2 px-6 text-[14px] font-extrabold text-white mt-4"
        >
          Refresh Page
        </button>
      </div>
    </div>
  );
}