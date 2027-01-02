import { useState } from 'react';

// Deliberately independent of the translation system and application providers.
export function ErrorFallback({ error }: { error: Error }) {
  const [showDetails, setShowDetails] = useState(false);
  return (
    <main
      role="alert"
      className="min-h-[100dvh] w-full bg-[#F2F4F2] dark:bg-slate-950 flex items-center justify-center p-6 text-center"
    >
      <section className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 p-6 shadow-lg">
        <h1 className="mb-3 text-2xl font-bold text-red-700 dark:text-red-300">LifeOS needs to restart</h1>
        <p className="mb-6 text-sm text-slate-700 dark:text-slate-200">
          Something unexpected happened. Your saved data has not been intentionally changed.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-emerald-600 px-6 py-3 font-bold text-white"
          >
            Reload LifeOS
          </button>
          <button
            type="button"
            onClick={() => setShowDetails((visible) => !visible)}
            className="rounded-full border border-slate-300 px-5 py-3 font-semibold text-slate-800 dark:text-slate-100"
            aria-expanded={showDetails}
          >
            {showDetails ? 'Hide details' : 'Show details'}
          </button>
        </div>
        {showDetails && (
          <pre className="mt-5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-100 p-3 text-left text-xs text-slate-800 dark:bg-slate-900 dark:text-slate-200">
            {error.message}
          </pre>
        )}
      </section>
    </main>
  );
}
