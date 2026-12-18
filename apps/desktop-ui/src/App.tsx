import React, { useEffect } from 'react';
import { useMochiStore } from './store/useMochiStore';
import { CommandPaletteWindow } from './windows/command-palette/CommandPaletteWindow';
import { DashboardWindow } from './windows/dashboard/DashboardWindow';
import { OverlayWindow } from './windows/overlay/OverlayWindow';
import { WallpaperWindow } from './windows/wallpaper/WallpaperWindow';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class WindowErrorBoundary extends React.Component<
  { windowKind: string; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Unexpected render error' };
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="w-full h-full flex items-center justify-center p-6 bg-[var(--surface-canvas,#151921)] text-[var(--text-primary,#f7efe7)]">
        <div className="max-w-md w-full p-5 rounded-2xl border border-[var(--border-subtle,rgba(255,255,255,0.16))] bg-[var(--surface-widget-elevated,rgba(35,42,55,0.94))] shadow-2xl flex flex-col gap-3">
          <div className="text-sm font-extrabold">NovaWalldesk ({this.props.windowKind})</div>
          <p className="text-xs text-[var(--text-secondary,#d4dce8)] break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="self-start px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary,#ff94b2)] text-white text-xs font-bold cursor-pointer hover:opacity-90"
          >
            Muat Ulang
          </button>
        </div>
      </div>
    );
  }
}

export const App: React.FC = () => {
  const init = useMochiStore((s) => s.init);
  const windowKind = new URLSearchParams(window.location.search).get('window') || 'dashboard';

  useEffect(() => {
    document.body.classList.remove('window-transparent', 'window-dashboard', 'window-wallpaper');
    if (windowKind === 'dashboard') {
      document.body.classList.add('window-dashboard');
    } else if (windowKind === 'wallpaper') {
      document.body.classList.add('window-wallpaper');
    } else {
      document.body.classList.add('window-transparent');
    }

    if (windowKind !== 'command-palette') {
      init();
    }
  }, [windowKind, init]);

  const content = (() => {
    switch (windowKind) {
      case 'wallpaper':
        return <WallpaperWindow />;
      case 'overlay':
        return <OverlayWindow />;
      case 'command-palette':
        return <CommandPaletteWindow />;
      default:
        return <DashboardWindow />;
    }
  })();

  return <WindowErrorBoundary windowKind={windowKind}>{content}</WindowErrorBoundary>;
};

export default App;
