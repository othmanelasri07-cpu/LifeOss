import { Component, type ComponentType, type ErrorInfo, type ReactNode } from 'react';

interface ErrorFallbackProps {
  error: Error;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  FallbackComponent: ComponentType<ErrorFallbackProps>;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Keep diagnostics in the browser console without exposing them to users.
    console.error('LifeOS render error:', error, errorInfo.componentStack);
  }

  render() {
    if (this.state.hasError) {
      const Fallback = this.props.FallbackComponent;
      return <Fallback error={this.state.error ?? new Error('Unknown application error')} />;
    }

    return this.props.children;
  }
}
