import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from '../src/components/ErrorBoundary/ErrorBoundary';
import { ErrorFallback } from '../src/components/ErrorBoundary/ErrorFallback';

function DeliberateRenderFailure(): never {
  throw new Error('LifeOS ErrorBoundary forced-render test');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary FallbackComponent={ErrorFallback}>
      <DeliberateRenderFailure />
    </ErrorBoundary>
  </StrictMode>
);
