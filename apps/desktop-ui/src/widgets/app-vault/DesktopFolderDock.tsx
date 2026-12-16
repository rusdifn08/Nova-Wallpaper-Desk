import React, { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import { AppIconBadge } from '../apps/AppGenreFoldersWidget';
import { FolderPopoverPanel } from './FolderPopoverPanel';

export const DesktopFolderDock: React.FC = () => {
  const { appFolders, appShortcuts, settings, refreshBootstrap } = useMochiStore();
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [osIconsHidden, setOsIconsHidden] = useState<boolean>(true);

  useEffect(() => {
    void commands.getWindowsDesktopIconsVisible().then((res) => {
      if (res.status === 'ok') setOsIconsHidden(!res.data);
    });
  }, [settings?.wallpaper.desktop_vault_hide_os_icons]);

  const dockPos = settings?.wallpaper.desktop_vault_dock_position ?? 'bottom_left';
  const singleClick = settings?.wallpaper.desktop_vault_single_click ?? true;

  const grouped = useMemo(() => {
    const map = new Map<string, typeof appShortcuts>();
    for (const f of appFolders) map.set(f.id, []);
    for (const s of appShortcuts) {
      const bucket = map.get(s.folder_id);
      if (bucket) bucket.push(s);
    }
    return map;
  }, [appFolders, appShortcuts]);

  if (!settings || dockPos === 'drawer_only' || appFolders.length === 0) {
    return null;
  }

  const activeFolder = appFolders.find((f) => f.id === openFolderId) ?? null;

  const anchorClass =
    dockPos === 'left_rail'
      ? 'top-14 left-3 flex-col items-start'
      : dockPos === 'top_pill'
      ? 'top-3 left-1/2 -translate-x-1/2 flex-col items-center'
      : 'bottom-1.5 left-4 flex-col items-start';

  const isHorizontal = dockPos !== 'left_rail';

  const handleToggleOsIcons = async () => {
    const nextHide = !osIconsHidden;
    const res = await commands.setWindowsDesktopIconsVisible(!nextHide);
    if (res.status === 'ok') {
      setOsIconsHidden(!res.data);
      await refreshBootstrap();
    }
  };

  return (
    <div className={`fixed z-30 flex gap-2 pointer-events-none ${anchorClass}`}>
      {/* Expanded Folder Popover (opens upward cleanly) */}
      {activeFolder && dockPos !== 'top_pill' && (
        <FolderPopoverPanel
          folder={activeFolder}
          allFolders={appFolders}
          apps={grouped.get(activeFolder.id) ?? []}
          singleClickLaunch={singleClick}
          onClose={() => setOpenFolderId(null)}
        />
      )}

      {/* Collapsed macOS/iOS Squircle Folder Portal Dock */}
      <div
        data-overlay-hitbox="vault_dock"
        className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-xl ${
          isHorizontal ? 'flex-row' : 'flex-col'
        }`}
      >
        {appFolders.slice(0, 6).map((folder) => {
          const apps = grouped.get(folder.id) ?? [];
          const top4 = apps.slice(0, 4);
          const isOpen = openFolderId === folder.id;

          return (
            <button
              key={folder.id}
              type="button"
              onClick={() => setOpenFolderId((cur) => (cur === folder.id ? null : folder.id))}
              title={`${folder.name} (${apps.length} aplikasi)`}
              className={`group relative flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-xl transition-all cursor-pointer ${
                isOpen
                  ? 'bg-[var(--accent-primary)]/20 ring-2 ring-[var(--accent-primary)]'
                  : 'hover:bg-[var(--surface-interactive)] hover:-translate-y-0.5'
              }`}
            >
              {/* 2x2 Mini-Preview Squircle Grid */}
              <div
                className="relative w-10 h-10 rounded-xl p-1 grid grid-cols-2 gap-0.5 border border-[var(--border-subtle)] shadow-xs overflow-hidden"
                style={{
                  backgroundColor: `color-mix(in srgb, ${folder.accent_hex} 16%, var(--surface-interactive))`,
                }}
              >
                {top4.length === 0 ? (
                  <span className="col-span-2 flex items-center justify-center text-sm leading-none">
                    {folder.icon_emoji}
                  </span>
                ) : (
                  top4.map((a) => (
                    <div key={a.id} className="w-full h-full flex items-center justify-center overflow-hidden">
                      <AppIconBadge
                        app={a}
                        genreEmoji={folder.icon_emoji}
                        accentHex={folder.accent_hex}
                        size="sm"
                      />
                    </div>
                  ))
                )}
              </div>

              {/* Concise Label + Item Count */}
              <div className="flex items-center gap-0.5 max-w-[58px]">
                <span className="text-[9px] font-bold truncate leading-tight">
                  {folder.name.split(' ')[0]}
                </span>
                <span className="text-[8px] px-1 rounded-full bg-black/10 tabular-nums font-bold">
                  {apps.length}
                </span>
              </div>
            </button>
          );
        })}

        {/* Non-Destructive OS Desktop Icon Clean Mode Pill */}
        <div className={`${isHorizontal ? 'pl-1.5 ml-0.5 border-l' : 'pt-1 border-t'} border-[var(--border-subtle)] flex items-center`}>
          <button
            type="button"
            onClick={() => void handleToggleOsIcons()}
            title={
              osIconsHidden
                ? 'Tampilkan Ikon Bawaan Desktop Windows'
                : 'Mode Desktop Bersih: Sembunyikan ikon berantakan Windows secara aman'
            }
            className={`px-2 py-1.5 rounded-xl text-[9px] font-extrabold flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
              osIconsHidden
                ? 'bg-[var(--accent-secondary)] text-white shadow-xs'
                : 'bg-[var(--surface-interactive)] hover:opacity-85'
            }`}
          >
            {osIconsHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{osIconsHidden ? 'Tampil' : 'Bersih'}</span>
          </button>
        </div>
      </div>

      {/* Expanded Popover drops downward when dock is top_pill */}
      {activeFolder && dockPos === 'top_pill' && (
        <FolderPopoverPanel
          folder={activeFolder}
          allFolders={appFolders}
          apps={grouped.get(activeFolder.id) ?? []}
          singleClickLaunch={singleClick}
          onClose={() => setOpenFolderId(null)}
        />
      )}
    </div>
  );
};
