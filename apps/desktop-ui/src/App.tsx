import React, { useEffect } from 'react';
import { useMochiStore } from './store/useMochiStore';
import { CommandPaletteWindow } from './windows/command-palette/CommandPaletteWindow';
import { DashboardWindow } from './windows/dashboard/DashboardWindow';
import { OverlayWindow } from './windows/overlay/OverlayWindow';
import { WallpaperWindow } from './windows/wallpaper/WallpaperWindow';

export const App: React.FC = () => {
  const init = useMochiStore((s) => s.init);
  const windowKind = new URLSearchParams(window.location.search).get('window') || 'dashboard';

  useEffect(() => {
    document.body.classList.remove('window-transparent', 'window-dashboard');
    if (windowKind === 'dashboard') {
      document.body.classList.add('window-dashboard');
    } else {
      document.body.classList.add('window-transparent');
    }

    if (windowKind !== 'command-palette') {
      init();
    }
  }, [windowKind, init]);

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
};

export default App;
