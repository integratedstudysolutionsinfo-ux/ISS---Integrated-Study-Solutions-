import React, { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, AlertTriangle, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // If it's a module loading error (e.g. stale chunk after dev server restart or deployment),
    // automatically trigger a one-time clean page reload.
    const message = error?.message || '';
    if (
      message.includes('Importing a module script failed') ||
      message.includes('Failed to fetch dynamically imported module') ||
      message.includes('error loading dynamically imported module')
    ) {
      const reloadKey = 'eb_reload_' + window.location.pathname;
      if (!sessionStorage.getItem(reloadKey)) {
        sessionStorage.setItem(reloadKey, '1');
        window.location.reload();
      }
    }
  }

  private handleReload = () => {
    // Clear any reload flags and do a hard reload
    sessionStorage.clear();
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      const isModuleError =
        this.state.error?.message?.includes('Importing a module script failed') ||
        this.state.error?.message?.includes('dynamically imported');

      return (
        <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6 font-['Poppins',sans-serif]">
          <div className="max-w-md w-full bg-slate-800/80 border border-slate-700/80 rounded-3xl p-8 text-center shadow-2xl backdrop-blur-md space-y-6">
            <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center mx-auto text-amber-400">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white">
                {isModuleError ? 'Application Update Available' : 'Something Went Wrong'}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {isModuleError
                  ? 'A new version or component update was applied. Please reload to load the latest academy interface.'
                  : 'An unexpected issue occurred while rendering this page. You can reload or return to the homepage.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button
                onClick={this.handleReload}
                className="px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-sm transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Application</span>
              </button>

              <button
                onClick={this.handleGoHome}
                className="px-5 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Go to Homepage</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
