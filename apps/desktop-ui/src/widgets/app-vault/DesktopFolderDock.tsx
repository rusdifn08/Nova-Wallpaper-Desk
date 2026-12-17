import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, GripVertical } from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import { AppIconBadge } from '../apps/AppGenreFoldersWidget';
import { FolderPopoverPanel } from './FolderPopoverPanel';

const SHORT_FOLDER_NAMES: Record<string, string> = {
  games: 'Games',
  dev: 'Dev',
  multimedia: 'Media',
  tools: 'Tools',
  browsers: 'Web',
};

function shortFolderLabel(name: string, genreKey?: string): string {
  if (genreKey && SHORT_FOLDER_NAMES[genreKey]) return SHORT_FOLDER_NAMES[genreKey];
  const first = name.split(' ')[0] ?? name;
  return first.length > 7 ? `${first.slice(0, 6)}.` : first;
}

const POS_STORAGE_KEY = 'novadesk_folder_dock_pos';
const COLLAPSE_STORAGE_KEY = 'novadesk_folder_dock_collapsed';

interface DockPos {
  x: number;
  y: number;
}

function clampDockPos(x: number, y: number, w: number, h: number): DockPos {
  const vpW = Math.max(480, window.innerWidth || 1280);
  const vpH = Math.max(360, window.innerHeight || 720);
  return {
    x: Math.max(8, Math.min(vpW - w - 8, Math.round(x))),
    y: Math.max(8, Math.min(vpH - h - 8, Math.round(y))),
  };
}

function loadSavedPos(): DockPos | null {
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DockPos>;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    // Ignore corrupt localStorage
  }
  return null;
}

export const DesktopFolderDock: React.FC = () => {
  const { appFolders, appShortcuts, settings, refreshBootstrap } = useMochiStore();
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [osIconsHidden, setOsIconsHidden] = useState<boolean>(true);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [pos, setPos] = useState<DockPos | null>(loadSavedPos);

  const dockRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
    fromArrow: boolean;
  } | null>(null);

  useEffect(() => {
    void commands.getWindowsDesktopIconsVisible().then((res) => {
      if (res.status === 'ok') setOsIconsHidden(!res.data);
    });
  }, [settings?.wallpaper.desktop_vault_hide_os_icons]);

  // Keep custom position safely clamped inside viewport when resizing or toggling collapse
  useEffect(() => {
    const syncBounds = () => {
      setPos((cur) => {
        if (!cur) return null;
        const rect = dockRef.current?.getBoundingClientRect();
        const w = Math.max(40, rect?.width ?? (collapsed ? 42 : 340));
        const h = Math.max(40, rect?.height ?? 62);
        return clampDockPos(cur.x, cur.y, w, h);
      });
    };
    syncBounds();
    window.addEventListener('resize', syncBounds);
    return () => window.removeEventListener('resize', syncBounds);
  }, [collapsed]);

  // Report Folder Dock bounds so ProPetCanvas walks in a guaranteed collision-free corridor
  useEffect(() => {
    const publishObstacle = () => {
      const el = dockRef.current;
      const r = el?.getBoundingClientRect();
      try {
        const raw = localStorage.getItem('novadesk_bottom_obstacles');
        const cur = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
        cur.folderDock = r
          ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
          : null;
        localStorage.setItem('novadesk_bottom_obstacles', JSON.stringify(cur));
      } catch {
        // ignore
      }
    };
    const ro = new ResizeObserver(publishObstacle);
    if (dockRef.current) ro.observe(dockRef.current);
    publishObstacle();
    return () => ro.disconnect();
  }, [collapsed, pos, appFolders.length]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const ds = dragRef.current;
      if (!ds) return;
      const dx = e.clientX - ds.startX;
      const dy = e.clientY - ds.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        ds.moved = true;
      }
      if (!ds.moved) return;
      const rect = dockRef.current?.getBoundingClientRect();
      const w = Math.max(40, rect?.width ?? 60);
      const h = Math.max(40, rect?.height ?? 56);
      const clamped = clampDockPos(ds.origX + dx, ds.origY + dy, w, h);
      setPos(clamped);
    };

    const onUp = () => {
      const ds = dragRef.current;
      if (!ds) return;
      dragRef.current = null;
      if (ds.moved) {
        setPos((latest) => {
          if (latest) {
            try {
              localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(latest));
            } catch {
              // ignore
            }
          }
          return latest;
        });
      } else if (ds.fromArrow) {
        toggleCollapse(false);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const toggleCollapse = (next: boolean) => {
    setCollapsed(next);
    if (next) setOpenFolderId(null);
    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, String(next));
    } catch {
      // ignore
    }
  };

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

  const defaultAnchorClass =
    dockPos === 'left_rail'
      ? 'top-14 left-3 flex-col items-start'
      : dockPos === 'top_pill'
      ? 'top-3 left-1/2 -translate-x-1/2 flex-col items-center'
      : 'bottom-2 left-4 flex-col items-start';

  const isHorizontal = pos !== null || dockPos !== 'left_rail';
  const openBelow =
    (pos !== null && pos.y < (window.innerHeight || 720) * 0.45) ||
    (pos === null && dockPos === 'top_pill');

  const handleToggleOsIcons = async () => {
    const nextHide = !osIconsHidden;
    const res = await commands.setWindowsDesktopIconsVisible(!nextHide);
    if (res.status === 'ok') {
      setOsIconsHidden(!res.data);
      await refreshBootstrap();
    }
  };

  const startDrag = (fromArrow: boolean) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const rect = dockRef.current?.getBoundingClientRect();
    const origX = pos?.x ?? rect?.left ?? 16;
    const origY = pos?.y ?? rect?.top ?? Math.max(16, (window.innerHeight || 720) - 72);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX,
      origY,
      moved: false,
      fromArrow,
    };
  };

  const resetPosition = () => {
    setPos(null);
    try {
      localStorage.removeItem(POS_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const popoverNode = activeFolder ? (
    <FolderPopoverPanel
      folder={activeFolder}
      allFolders={appFolders}
      apps={grouped.get(activeFolder.id) ?? []}
      singleClickLaunch={singleClick}
      onClose={() => setOpenFolderId(null)}
    />
  ) : null;

  return (
    <div
      ref={dockRef}
      className={`fixed z-[42] flex flex-col items-start gap-2 pointer-events-none ${
        pos ? '' : defaultAnchorClass
      }`}
      style={pos ? { left: `${pos.x}px`, top: `${pos.y}px` } : undefined}
    >
      {/* Expanded Folder Popover opens upward cleanly unless anchored near top */}
      {!collapsed && !openBelow && popoverNode}

      {collapsed ? (
        /* Collapsed Arrow-Only Tab (Zero Clutter) */
        <button
          type="button"
          data-hitbox-id="vault_dock"
          onPointerDown={startDrag(true)}
          onDoubleClick={resetPosition}
          title="Buka Folder Aplikasi (seret untuk pindah posisi, klik 2x untuk reset)"
          className="nova-folder-dock-surface pointer-events-auto w-10 h-10 rounded-full mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-xl flex items-center justify-center text-[var(--accent-primary)] hover:scale-105 active:scale-95 transition-transform cursor-grab active:cursor-grabbing"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      ) : (
        /* Expanded macOS/iOS Squircle Folder Portal Dock + Drag Grip + Arrow Collapse */
        <div
          data-hitbox-id="vault_dock"
          className={`nova-folder-dock-surface pointer-events-auto flex items-center gap-1.5 px-2 py-1.5 rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-xl ${
            isHorizontal ? 'flex-row' : 'flex-col'
          }`}
        >
          <button
            type="button"
            onPointerDown={startDrag(false)}
            onDoubleClick={resetPosition}
            title="Seret untuk memindahkan posisi Folder Dock (klik 2x untuk reset)"
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-interactive)] cursor-grab active:cursor-grabbing shrink-0"
          >
            <GripVertical className="w-4 h-4" />
          </button>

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
                <div
                  className="relative w-9 h-9 rounded-xl p-1 grid grid-cols-2 gap-0.5 border border-[var(--border-subtle)] shadow-xs overflow-hidden"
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

                <div className="flex items-center gap-0.5 max-w-[56px]">
                  <span className="text-[9px] font-bold truncate leading-tight">
                    {shortFolderLabel(folder.name, folder.genre_key)}
                  </span>
                  <span className="text-[8px] px-1 rounded-full bg-black/10 tabular-nums font-bold">
                    {apps.length}
                  </span>
                </div>
              </button>
            );
          })}

          {/* Non-Destructive OS Desktop Icon Clean Mode Pill + Collapse Arrow */}
          <div
            className={`${
              isHorizontal ? 'pl-1.5 ml-0.5 border-l' : 'pt-1 border-t'
            } border-[var(--border-subtle)] flex items-center gap-1`}
          >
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

            <button
              type="button"
              onClick={() => toggleCollapse(true)}
              title="Tutup / Sembunyikan ke tombol panah"
              className="p-1.5 rounded-xl bg-[var(--surface-interactive)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:opacity-90 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {!collapsed && openBelow && popoverNode}
    </div>
  );
};
