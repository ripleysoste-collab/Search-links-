import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  inline?: boolean;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

function resolveBoundaryCopy(): {
  title: string;
  body: string;
  retry: string;
  reload: string;
} {
  const lang =
    typeof document !== 'undefined'
      ? (document.documentElement.lang || navigator.language || 'es').toLowerCase()
      : 'es';

  if (lang.startsWith('pt')) {
    return {
      title: 'Algo interrompeu a visualização',
      body: 'Você pode tentar novamente ou recarregar a página para continuar.',
      retry: 'Tentar novamente',
      reload: 'Recarregar',
    };
  }
  if (lang.startsWith('en')) {
    return {
      title: 'Something interrupted this view',
      body: 'You can retry or reload the page to restore your workspace.',
      retry: 'Try again',
      reload: 'Reload page',
    };
  }
  return {
    title: 'Algo interrumpió esta vista',
    body: 'Puedes intentar de nuevo o recargar la página para continuar.',
    retry: 'Intentar de nuevo',
    reload: 'Recargar página',
  };
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[AppErrorBoundary] Recovered from render error:', error, info);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback !== undefined) {
      return this.props.fallback;
    }

    const copy = resolveBoundaryCopy();

    if (this.props.inline) {
      return (
        <div
          role="alert"
          className="w-full h-full min-h-[160px] flex flex-col items-center justify-center p-6 text-center bg-white/90 text-slate-900 rounded-2xl"
        >
          <p className="text-sm font-semibold text-slate-900">{copy.title}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-3 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {copy.retry}
          </button>
        </div>
      );
    }

    return (
      <main
        role="alert"
        className="min-h-dvh w-full bg-[#f4fbf7] text-slate-950 flex flex-col items-center justify-center px-6 py-12 text-center"
      >
        <div className="w-full max-w-[400px] rounded-3xl bg-white border border-slate-200/85 shadow-[0_18px_48px_-18px_rgba(15,23,42,0.12)] px-6 py-8">
          <h1 className="text-lg font-semibold tracking-tight text-slate-950">
            {copy.title}
          </h1>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">
            {copy.body}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={this.handleReset}
              className="w-full sm:w-auto min-h-[42px] px-5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 transition-colors cursor-pointer"
            >
              {copy.retry}
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full sm:w-auto min-h-[42px] px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {copy.reload}
            </button>
          </div>
        </div>
      </main>
    );
  }
}
