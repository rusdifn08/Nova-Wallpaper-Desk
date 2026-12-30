import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownAZ,
  ExternalLink,
  Flame,
  FolderOpen,
  RefreshCw,
  Search,
  Shield,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { commands, type AppFolder, type AppShortcut } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';
import { AppIconBadge } from '../apps/AppGenreFoldersWidget';

interface ContextMenuState {
  app: AppShortcut;
  x: number;
  y: number;
}

export const FolderPopoverPanel: React.FC<{
  folder: AppFolder;
  allFolders: AppFolder[];
  apps: AppShortcut[];
  singleClickLaunch: boolean;
  maxHeightPx?: number;
  onClose: () => void;
}> = ({ folder, allFolders, apps, singleClickLaunch, maxHeightPx, onClose }) => {
  const { refreshBootstrap } = useMochiStore();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'frequent' | 'az'>('frequent');
  const [scanning, setScanning] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<ContextMenuState | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (ctxMenu) setCtxMenu(null);
        else onClose();
      } else if (e.key === 'Enter' && selectedAppId && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setLaunchingId(selectedAppId);
        setTimeout(() => void launch(selectedAppId, false), 160);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ctxMenu, onClose, selectedAppId]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = apps.filter((a) => (!q ? true : a.name.toLowerCase().includes(q)));
    return [...list].sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      if (sortBy === 'az') return a.name.localeCompare(b.name);
      if (b.launch_count !== a.launch_count) return b.launch_count - a.launch_count;
      return a.name.localeCompare(b.name);
    });
  }, [apps, search, sortBy]);

  const launch = async (shortcutId: string, asAdmin = false) => {
    setCtxMenu(null);
    await commands.launchAppShortcutWithMode(shortcutId, asAdmin);
    await refreshBootstrap();
    onClose();
  };

  return (
    <div
      data-overlay-hitbox="vault_popover"
      data-hitbox-id="vault_popover"
      onClick={() => {
        setCtxMenu(null);
        setSelectedAppId(null);
      }}
      style={maxHeightPx ? { maxHeight: `${maxHeightPx}px` } : undefined}
      className={`pointer-events-auto relative ${
        maxHeightPx ? 'w-full' : 'w-[430px]'
      } max-w-[92vw] overflow-hidden rounded-2xl mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] shadow-2xl p-3.5 flex flex-col gap-2.5 animate-in fade-in zoom-in-95 duration-150`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2.5 h-6 rounded-full shrink-0"
            style={{ background: folder.accent_hex }}
          />
          <span className="text-sm font-extrabold truncate">
            {folder.icon_emoji} {folder.name}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--surface-interactive)] font-bold tabular-nums shrink-0">
            {apps.length}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'frequent' ? 'az' : 'frequent'))}
            title={sortBy === 'frequent' ? 'Urutan: Sering Dipakai' : 'Urutan: A–Z'}
            className="px-2 py-1 rounded-lg bg-[var(--surface-interactive)] text-[10px] font-bold flex items-center gap-1 cursor-pointer hover:opacity-85"
          >
            {sortBy === 'frequent' ? <Flame className="w-3 h-3 text-amber-500" /> : <ArrowDownAZ className="w-3 h-3" />}
            <span>{sortBy === 'frequent' ? 'Populer' : 'A–Z'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              setScanning(true);
              try {
                await commands.scanDesktopApps();
                await refreshBootstrap();
              } finally {
                setScanning(false);
              }
            }}
            title="Pindai Ulang Desktop"
            className="p-1.5 rounded-lg bg-[var(--surface-interactive)] cursor-pointer hover:opacity-85"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Instant Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Cari di ${folder.name}...`}
          className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-xs outline-none"
        />
      </div>

      {/* 4-Column Crisp Native Icon Grid */}
      <div className="grid grid-cols-4 gap-2 flex-1 min-h-0 overflow-y-auto mochi-scroll pr-1 content-start">
        {filteredApps.length === 0 ? (
          <div className="col-span-4 py-6 text-center text-xs text-[var(--text-muted)]">
            Tidak ada aplikasi cocok.
          </div>
        ) : (
          filteredApps.map((app) => {
            const isSelected = selectedAppId === app.id;
            const isLaunching = launchingId === app.id;
            return (
              <div
                key={app.id}
                data-selected={isSelected || isLaunching ? 'true' : 'false'}
                onClick={(e) => {
                  e.stopPropagation();
                  setCtxMenu(null);
                  setSelectedAppId(app.id);
                  if (singleClickLaunch) {
                    setLaunchingId(app.id);
                    setTimeout(() => void launch(app.id, false), 200);
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setSelectedAppId(app.id);
                  setLaunchingId(app.id);
                  setTimeout(() => void launch(app.id, false), 150);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedAppId(app.id);
                  const vpW = window.innerWidth || 1280;
                  const vpH = window.innerHeight || 720;
                  setCtxMenu({
                    app,
                    x: Math.max(12, Math.min(vpW - 224, e.clientX)),
                    y: Math.max(12, Math.min(vpH - 280, e.clientY)),
                  });
                }}
                title={`${app.name}\n${app.target_path}\n(Klik untuk pilih, klik kanan untuk opsi)`}
                className={`mochi-app-tile group relative flex flex-col items-center gap-1.5 p-2 rounded-xl border cursor-pointer transition-all hover:-translate-y-0.5 active:scale-95 text-center select-none ${
                  isSelected || isLaunching
                    ? 'bg-sky-500/22 border-sky-400 ring-2 ring-sky-400/80 shadow-md'
                    : 'bg-[var(--surface-interactive)]/65 hover:bg-[var(--surface-interactive)] border-transparent hover:border-sky-400/45'
                }`}
              >
                {(isSelected || isLaunching) && (
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 ring-2 ring-white absolute top-1 left-1 shadow-xs" />
                )}
                {app.is_pinned && (
                  <Star className="w-2.5 h-2.5 text-amber-500 fill-current absolute top-1 right-1" />
                )}
                <AppIconBadge
                  app={app}
                  genreEmoji={folder.icon_emoji}
                  accentHex={folder.accent_hex}
                  size="lg"
                />
                <span className="text-[10px] font-semibold leading-tight line-clamp-2 w-full break-words">
                  {app.name}
                </span>
                {isLaunching && (
                  <span className="px-1.5 py-0.5 rounded-full bg-sky-500 text-white text-[9px] font-bold shadow-xs">
                    Membuka...
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)]">
        <span>{singleClickLaunch ? '1× klik buka · Klik kanan opsi' : '2× klik buka · Klik kanan opsi'}</span>
        <button
          type="button"
          onClick={() => {
            onClose();
            void commands.openDashboardWithView('apps');
          }}
          className="font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          Kelola Folder →
        </button>
      </div>

      {/* Native-Style Context Menu (viewport-clamped fixed overlay) */}
      {ctxMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed z-[90] w-52 rounded-xl mochi-widget-surface bg-[var(--surface-widget-elevated,var(--surface-widget))] border border-[var(--border-subtle)] shadow-2xl p-1.5 text-xs flex flex-col gap-0.5"
          style={{ left: `${ctxMenu.x}px`, top: `${ctxMenu.y}px` }}
        >
          <div className="px-2 py-1 text-[10px] font-extrabold text-[var(--text-secondary)] truncate border-b border-[var(--border-subtle)] mb-0.5">
            {ctxMenu.app.name}
          </div>
          <button
            type="button"
            onClick={() => void launch(ctxMenu.app.id, false)}
            className="px-2 py-1.5 rounded-lg hover:bg-[var(--surface-interactive)] flex items-center gap-2 text-left cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[var(--accent-primary)]" /> Buka Aplikasi
          </button>
          <button
            type="button"
            onClick={() => void launch(ctxMenu.app.id, true)}
            className="px-2 py-1.5 rounded-lg hover:bg-[var(--surface-interactive)] flex items-center gap-2 text-left cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-amber-500" /> Jalankan sebagai Admin
          </button>
          <button
            type="button"
            onClick={async () => {
              await commands.openAppShortcutLocation(ctxMenu.app.id);
              setCtxMenu(null);
            }}
            className="px-2 py-1.5 rounded-lg hover:bg-[var(--surface-interactive)] flex items-center gap-2 text-left cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" /> Buka Lokasi File
          </button>
          <button
            type="button"
            onClick={async () => {
              await commands.togglePinApp(ctxMenu.app.id);
              await refreshBootstrap();
              setCtxMenu(null);
            }}
            className="px-2 py-1.5 rounded-lg hover:bg-[var(--surface-interactive)] flex items-center gap-2 text-left cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 text-amber-500" />{' '}
            {ctxMenu.app.is_pinned ? 'Lepas Pin Favorit' : 'Sematkan ke Favorit'}
          </button>

          <div className="px-2 pt-1 pb-0.5 text-[9px] font-bold uppercase text-[var(--text-muted)]">
            Pindah ke Folder:
          </div>
          <div className="flex flex-wrap gap-1 px-1.5 pb-1">
            {allFolders
              .filter((f) => f.id !== ctxMenu.app.folder_id)
              .map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={async () => {
                    await commands.moveAppToFolder(ctxMenu.app.id, f.id);
                    await refreshBootstrap();
                    setCtxMenu(null);
                  }}
                  className="px-1.5 py-0.5 rounded bg-[var(--surface-interactive)] hover:bg-[var(--accent-primary)] hover:text-white text-[10px] cursor-pointer"
                >
                  {f.icon_emoji} {f.name.split(' ')[0]}
                </button>
              ))}
          </div>

          <button
            type="button"
            onClick={async () => {
              await commands.deleteAppShortcut(ctxMenu.app.id);
              await refreshBootstrap();
              setCtxMenu(null);
            }}
            className="px-2 py-1.5 rounded-lg hover:bg-rose-500/15 text-rose-600 flex items-center gap-2 text-left cursor-pointer border-t border-[var(--border-subtle)]"
          >
            <Trash2 className="w-3.5 h-3.5" /> Sembunyikan dari Folder
          </button>
        </div>
      )}
    </div>
  );
};
