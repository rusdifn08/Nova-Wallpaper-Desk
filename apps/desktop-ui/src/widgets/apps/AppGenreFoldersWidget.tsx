import React, { useMemo, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import {
  AppWindow,
  Eye,
  EyeOff,
  FolderPlus,
  LayoutGrid,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { commands, type AppFolder, type AppShortcut } from '../../bindings';
import { applyGenreFencesLayout } from '../../design-system/applySkin';
import { useMochiStore } from '../../store/useMochiStore';

const GENRE_OPTIONS = [
  { key: 'games', label: 'Games', emoji: '🎮', accent: '#EF4444' },
  { key: 'dev', label: 'Developer', emoji: '💻', accent: '#38BDF8' },
  { key: 'multimedia', label: 'Multimedia & Design', emoji: '🎬', accent: '#A855F7' },
  { key: 'tools', label: 'Tools & Utilities', emoji: '🛠️', accent: '#F59E0B' },
  { key: 'browsers', label: 'Browsers & Social', emoji: '🌐', accent: '#10B981' },
  { key: 'custom', label: 'Custom Folder', emoji: '📁', accent: '#FF5B37' },
];

export const AppIconBadge: React.FC<{
  app: AppShortcut;
  genreEmoji?: string;
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ app, genreEmoji = '💠', accentHex = 'var(--accent-primary)', size = 'md' }) => {
  const [imgErr, setImgErr] = useState(false);
  const dim =
    size === 'sm' ? 'w-6 h-6 rounded-md' : size === 'lg' ? 'w-10 h-10 rounded-xl' : 'w-8 h-8 rounded-xl';

  if (app.icon_url && !imgErr) {
    return (
      <img
        src={app.icon_url}
        alt={app.name}
        onError={() => setImgErr(true)}
        className={`${dim} object-contain shrink-0 drop-shadow-sm select-none`}
        draggable={false}
      />
    );
  }

  return (
    <div
      className={`${dim} flex items-center justify-center shrink-0 font-bold text-sm border border-[var(--border-subtle)]`}
      style={{ backgroundColor: `color-mix(in srgb, ${accentHex} 18%, transparent)` }}
    >
      <span className="leading-none">{genreEmoji}</span>
    </div>
  );
};

export const AppTile: React.FC<{
  app: AppShortcut;
  folder?: AppFolder;
  compact?: boolean;
  selected?: boolean;
  launching?: boolean;
  onSelect?: (id: string) => void;
  onLaunch: (id: string) => void;
}> = ({
  app,
  folder,
  compact = false,
  selected = false,
  launching = false,
  onSelect,
  onLaunch,
}) => {
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  return (
    <div
      data-hitbox-id={`app_launch_${app.id}`}
      data-selected={selected || launching ? 'true' : 'false'}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(app.id);
        onLaunch(app.id);
      }}
      title={`Buka ${app.name}\n${app.target_path}`}
      className={`mochi-app-tile group relative flex flex-col items-center justify-start gap-1 p-2 rounded-xl border cursor-pointer transition-all hover:-translate-y-0.5 active:scale-95 text-center select-none ${
        selected || launching
          ? 'bg-sky-500/22 border-sky-400 ring-2 ring-sky-400/80 shadow-md'
          : 'bg-[var(--surface-interactive)]/70 hover:bg-[var(--surface-interactive)] border-transparent hover:border-sky-400/50'
      }`}
    >
      {(selected || launching) && (
        <span className="w-2 h-2 rounded-full bg-sky-400 ring-2 ring-white absolute top-1 left-1 shadow-xs" />
      )}
      <button
        type="button"
        onClick={async (e) => {
          e.stopPropagation();
          await commands.togglePinApp(app.id);
          await refreshBootstrap();
        }}
        title={app.is_pinned ? 'Lepas Pin' : 'Pin di atas'}
        className={`absolute top-1 right-1 p-0.5 rounded cursor-pointer transition-opacity ${
          app.is_pinned
            ? 'text-amber-500 opacity-100'
            : 'opacity-0 group-hover:opacity-75 hover:opacity-100'
        }`}
      >
        <Star className={`w-2.5 h-2.5 ${app.is_pinned ? 'fill-current' : ''}`} />
      </button>

      <AppIconBadge
        app={app}
        genreEmoji={folder?.icon_emoji}
        accentHex={folder?.accent_hex}
        size={compact ? 'md' : 'lg'}
      />

      <span className="text-[10px] font-semibold leading-tight line-clamp-2 w-full break-words">
        {app.name}
      </span>

      {launching && (
        <span className="px-1.5 py-0.5 rounded-full bg-sky-500 text-white text-[9px] font-bold shadow-xs">
          Membuka...
        </span>
      )}
    </div>
  );
};

export const AppGenreFoldersWidget: React.FC<{
  compact?: boolean;
  showDesktopAction?: boolean;
  onLaunched?: () => void;
}> = ({ compact = false, showDesktopAction = true, onLaunched }) => {
  const { appFolders, appShortcuts, widgets, workArea, refreshBootstrap } = useMochiStore();
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [scanning, setScanning] = useState(false);
  const [packing, setPacking] = useState(false);
  const [desktopIconsVisible, setDesktopIconsVisible] = useState<boolean | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);

  const selectedFolder: AppFolder | undefined = useMemo(() => {
    if (activeFolderId) return appFolders.find((f) => f.id === activeFolderId);
    return appFolders[0];
  }, [appFolders, activeFolderId]);

  const folderMap = useMemo(() => new Map(appFolders.map((f) => [f.id, f])), [appFolders]);

  const countsByFolder = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of appShortcuts) {
      map.set(s.folder_id, (map.get(s.folder_id) ?? 0) + 1);
    }
    return map;
  }, [appShortcuts]);

  const visibleApps: AppShortcut[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? appShortcuts.filter((a) => a.name.toLowerCase().includes(q))
      : selectedFolder
      ? appShortcuts.filter((a) => a.folder_id === selectedFolder.id)
      : appShortcuts;
  }, [appShortcuts, selectedFolder, search]);

  const handleScanDesktop = async () => {
    setScanning(true);
    try {
      await commands.scanDesktopApps();
      await refreshBootstrap();
    } finally {
      setScanning(false);
    }
  };

  const handleToggleDesktopIcons = async () => {
    const res = await commands.toggleWindowsDesktopIcons();
    if (res.status === 'ok') {
      setDesktopIconsVisible(res.data);
    }
  };

  const handlePackFences = async () => {
    setPacking(true);
    try {
      await applyGenreFencesLayout(appFolders, widgets, workArea);
      await refreshBootstrap();
    } finally {
      setPacking(false);
    }
  };

  const handleLaunch = async (shortcutId: string) => {
    setSelectedId(shortcutId);
    setLaunchingId(shortcutId);
    setTimeout(async () => {
      await commands.launchAppShortcut(shortcutId);
      await refreshBootstrap();
      setLaunchingId(null);
      onLaunched?.();
    }, 180);
  };

  return (
    <div className="flex flex-col gap-2.5 h-full min-h-0">
      {/* Header Toolbar */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <div className="relative flex-1 min-w-[130px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari game / multimedia / tools..."
            className="w-full pl-7 pr-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[11px] outline-none placeholder:text-[var(--text-muted)]"
          />
        </div>

        <button
          type="button"
          onClick={() => void handleScanDesktop()}
          title="Scan & ekstrak ikon aplikasi Desktop Windows"
          className="p-1.5 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] hover:opacity-90 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
        </button>

        {showDesktopAction && (
          <button
            type="button"
            onClick={() => void handlePackFences()}
            disabled={packing}
            title="Kemas tiap Genre (Games, Developer, Multimedia, Tools) menjadi kartu Fence tersendiri di Desktop"
            className="px-2.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 shadow-xs hover:opacity-95"
          >
            <LayoutGrid className="w-3 h-3" />
            <span>{packing ? 'Mengemas...' : 'Kemas Genre'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => void handleToggleDesktopIcons()}
          title={
            desktopIconsVisible === false
              ? 'Tampilkan Ikon Bawaan Desktop Windows'
              : 'Sembunyikan Ikon Bawaan Desktop Windows (aman & non-destruktif)'
          }
          className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)] hover:opacity-90 text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
        >
          {desktopIconsVisible === false ? (
            <Eye className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          ) : (
            <EyeOff className="w-3.5 h-3.5" />
          )}
          <span>{desktopIconsVisible === false ? 'Tampil Ikon' : 'Rapikan OS'}</span>
        </button>
      </div>

      {/* Scrollable Genre Folder Pills (never truncated cleanly) */}
      {!search.trim() && (
        <div className="flex items-center gap-1.5 overflow-x-auto mochi-scroll pb-1 shrink-0">
          {appFolders.map((folder) => {
            const active = selectedFolder?.id === folder.id;
            const count = countsByFolder.get(folder.id) ?? 0;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => setActiveFolderId(folder.id)}
                className={`mochi-folder-tab shrink-0 px-2.5 py-1.5 rounded-xl text-left transition-all cursor-pointer border flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/16 shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-interactive)]/75 hover:bg-[var(--surface-interactive)]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: folder.accent_hex }}
                />
                <span className="text-[11px] font-bold">
                  {folder.icon_emoji} {folder.name}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-black/10 tabular-nums font-bold">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Responsive Auto-Fill Real App Icon Grid */}
      <div
        className={`flex-1 min-h-0 overflow-y-auto mochi-scroll grid gap-1.5 pr-1 content-start ${
          compact ? 'max-h-56' : ''
        }`}
        style={{
          gridTemplateColumns: compact
            ? 'repeat(auto-fill, minmax(72px, 1fr))'
            : 'repeat(auto-fill, minmax(82px, 1fr))',
        }}
      >
        {visibleApps.length === 0 ? (
          <div className="col-span-full py-6 text-center text-[11px] text-[var(--text-muted)]">
            Belum ada aplikasi di genre ini. Klik refresh untuk scan Desktop Windows.
          </div>
        ) : (
          visibleApps.map((app) => (
            <AppTile
              key={app.id}
              app={app}
              folder={folderMap.get(app.folder_id)}
              compact={compact}
              selected={selectedId === app.id}
              launching={launchingId === app.id}
              onSelect={setSelectedId}
              onLaunch={(id) => void handleLaunch(id)}
            />
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// DEDICATED PER-GENRE DESKTOP FENCE CARD BODY (`app_fence:<folder_id>`)
// ============================================================================
export const AppGenreFenceCardBody: React.FC<{ folderId: string }> = ({ folderId }) => {
  const { appFolders, appShortcuts, refreshBootstrap } = useMochiStore();
  const [filter, setFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);

  const folder = appFolders.find((f) => f.id === folderId);
  const apps = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return appShortcuts.filter(
      (a) => a.folder_id === folderId && (!q || a.name.toLowerCase().includes(q)),
    );
  }, [appShortcuts, folderId, filter]);

  const handleLaunch = async (shortcutId: string) => {
    setSelectedId(shortcutId);
    setLaunchingId(shortcutId);
    setTimeout(async () => {
      await commands.launchAppShortcut(shortcutId);
      await refreshBootstrap();
      setLaunchingId(null);
    }, 180);
  };

  return (
    <div className="flex flex-col gap-2 h-full min-h-0">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ background: folder?.accent_hex ?? 'var(--accent-primary)' }}
          />
          <span className="text-xs font-extrabold truncate">
            {folder ? `${folder.icon_emoji} ${folder.name}` : 'Genre Apps'}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--surface-interactive)] font-bold tabular-nums shrink-0">
            {apps.length}
          </span>
        </div>

        {apps.length > 6 && (
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter..."
            className="w-24 px-2 py-0.5 rounded-lg bg-[var(--surface-interactive)] border border-[var(--border-subtle)] text-[10px] outline-none"
          />
        )}
      </div>

      <div
        className="flex-1 min-h-0 overflow-y-auto mochi-scroll grid gap-1.5 pr-0.5 content-start"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))' }}
      >
        {apps.length === 0 ? (
          <div className="col-span-full py-4 text-center text-[11px] text-[var(--text-muted)]">
            Folder kosong
          </div>
        ) : (
          apps.map((app) => (
            <AppTile
              key={app.id}
              app={app}
              folder={folder}
              compact
              selected={selectedId === app.id}
              launching={launchingId === app.id}
              onSelect={setSelectedId}
              onLaunch={(id) => void handleLaunch(id)}
            />
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// FULL DASHBOARD APP MANAGER & GENRE FOLDERS SECTION
// ============================================================================
export const AppManagerDashboardSection: React.FC = () => {
  const { appFolders, appShortcuts, widgets, workArea, refreshBootstrap } = useMochiStore();
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [newGenre, setNewGenre] = useState('custom');
  const [newEmoji, setNewEmoji] = useState('📁');
  const [newAccent, setNewAccent] = useState('#FF5B37');
  const [targetFolderId, setTargetFolderId] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [desktopVisible, setDesktopVisible] = useState<boolean | null>(null);

  const effectiveTargetFolder = targetFolderId || appFolders[0]?.id || '';

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await commands.createAppFolder({
      name: newName.trim(),
      genre_key: newGenre,
      icon_emoji: newEmoji,
      accent_hex: newAccent,
    });
    if (res.status === 'ok') {
      setNewName('');
      setStatusMsg(`Folder genre "${res.data.name}" dibuat!`);
      await refreshBootstrap();
    }
  };

  const handleAddAppFile = async () => {
    if (!effectiveTargetFolder) return;
    const picked = await openDialog({
      multiple: false,
      title: 'Pilih Aplikasi (.exe / .lnk / .url)',
      filters: [{ name: 'Aplikasi & Shortcut', extensions: ['exe', 'lnk', 'url'] }],
    });
    if (typeof picked !== 'string') return;
    const filename = picked.split(/[/\\]/).pop() || 'Aplikasi';
    const cleanName = filename.replace(/\.(exe|lnk|url)$/i, '');
    const res = await commands.addCustomAppShortcut({
      folder_id: effectiveTargetFolder,
      name: cleanName,
      target_path: picked,
    });
    if (res.status === 'ok') {
      setStatusMsg(`Ditambahkan "${cleanName}" ke folder!`);
      await refreshBootstrap();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Toolbar */}
      <div className="mochi-widget-surface p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-extrabold">
            Pengelola Aplikasi &amp; Folder Genre ({appShortcuts.length} aplikasi dalam {appFolders.length} folder)
          </div>
          <div className="text-xs text-[var(--text-secondary)]">
            Kemas semua aplikasi desktop Anda menjadi kartu Genre Fence profesional (Games, Developer, Multimedia, Tools) dengan ikon asli.
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await commands.scanDesktopApps();
              await refreshBootstrap();
              if (res.status === 'ok') {
                setStatusMsg(`Scan selesai! Total ${res.data.length} aplikasi + ikon Windows berhasil diproses.`);
              }
            }}
            className="mochi-tactile-btn px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Scan Desktop Otomatis
          </button>

          <button
            type="button"
            onClick={async () => {
              await applyGenreFencesLayout(appFolders, widgets, workArea);
              await refreshBootstrap();
              setStatusMsg(
                `${appFolders.length} kartu Genre Fence dipasang rapi di desktop! Gunakan Edit Layout untuk atur ukuran/posisi.`,
              );
            }}
            className="px-3 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5" /> Kemasan Genre ke Desktop
          </button>

          <button
            type="button"
            onClick={async () => {
              const res = await commands.toggleWindowsDesktopIcons();
              if (res.status === 'ok') {
                setDesktopVisible(res.data);
                setStatusMsg(
                  res.data
                    ? 'Ikon Desktop Windows ditampilkan kembali.'
                    : 'Ikon Desktop Windows disembunyikan (non-destruktif). Aplikasi tetap aman dan bisa dibuka langsung dari Genre Fences!',
                );
              }
            }}
            className="px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            {desktopVisible === false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {desktopVisible === false ? 'Tampilkan Ikon Desktop' : 'Sembunyikan Ikon Desktop'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="underline cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      {/* Create Custom Genre Folder + Quick Add Shortcut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form onSubmit={handleCreateFolder} className="mochi-widget-surface p-4 flex flex-col gap-2.5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-1.5">
            <FolderPlus className="w-3.5 h-3.5" /> Buat Folder Genre Baru
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama folder (mis. Desain)..."
              className="col-span-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface-interactive)] text-xs outline-none"
            />
            <select
              value={newGenre}
              onChange={(e) => {
                setNewGenre(e.target.value);
                const opt = GENRE_OPTIONS.find((g) => g.key === e.target.value);
                if (opt) {
                  setNewEmoji(opt.emoji);
                  setNewAccent(opt.accent);
                }
              }}
              className="px-2 py-1.5 rounded-lg bg-[var(--surface-interactive)] text-xs outline-none"
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.emoji} {g.label}
                </option>
              ))}
            </select>
            <input
              type="color"
              value={newAccent}
              onChange={(e) => setNewAccent(e.target.value)}
              className="w-full h-8 rounded-lg cursor-pointer bg-transparent"
              title="Warna folder"
            />
          </div>
          <button
            type="submit"
            className="w-fit px-3.5 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Folder
          </button>
        </form>

        <div className="mochi-widget-surface p-4 flex flex-col gap-2.5 justify-between">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-secondary)]">
            Tambah Aplikasi Manual / Cari Cepat
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={effectiveTargetFolder}
              onChange={(e) => setTargetFolderId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-interactive)] text-xs outline-none"
            >
              {appFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.icon_emoji} {f.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void handleAddAppFile()}
              className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Pilih File .exe / .lnk
            </button>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter semua aplikasi..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--surface-interactive)] text-xs outline-none"
            />
          </div>
        </div>
      </div>

      {/* Folder Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {appFolders.map((folder) => {
          const apps = appShortcuts.filter(
            (a) =>
              a.folder_id === folder.id &&
              (!search.trim() || a.name.toLowerCase().includes(search.toLowerCase())),
          );
          return (
            <div key={folder.id} className="mochi-widget-surface p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-6 rounded-full"
                    style={{ background: folder.accent_hex }}
                  />
                  <div>
                    <div className="text-sm font-extrabold">
                      {folder.icon_emoji} {folder.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Genre: {folder.genre_key} · {apps.length} item
                    </div>
                  </div>
                </div>
                {appFolders.length > 1 && (
                  <button
                    type="button"
                    onClick={async () => {
                      await commands.deleteAppFolder(folder.id);
                      await refreshBootstrap();
                    }}
                    title="Hapus folder (aplikasi dipindah aman)"
                    className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="max-h-64 overflow-y-auto mochi-scroll space-y-1.5 pr-1">
                {apps.length === 0 ? (
                  <div className="text-xs text-[var(--text-muted)] py-4 text-center">
                    Kosong
                  </div>
                ) : (
                  apps.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)]/65 hover:bg-[var(--surface-interactive)] text-xs"
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          await commands.launchAppShortcut(app.id);
                          await refreshBootstrap();
                        }}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left font-semibold cursor-pointer"
                        title={app.target_path}
                      >
                        <AppIconBadge
                          app={app}
                          genreEmoji={folder.icon_emoji}
                          accentHex={folder.accent_hex}
                          size="sm"
                        />
                        <span className="truncate">{app.name}</span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <select
                          value={app.folder_id}
                          onChange={async (e) => {
                            await commands.moveAppToFolder(app.id, e.target.value);
                            await refreshBootstrap();
                          }}
                          className="px-1.5 py-0.5 rounded bg-[var(--surface-widget)] text-[10px] outline-none cursor-pointer"
                          title="Pindah ke folder lain"
                        >
                          {appFolders.map((targetF) => (
                            <option key={targetF.id} value={targetF.id}>
                              {targetF.icon_emoji} {targetF.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            await commands.togglePinApp(app.id);
                            await refreshBootstrap();
                          }}
                          className={`p-1 rounded cursor-pointer ${
                            app.is_pinned ? 'text-amber-500' : 'opacity-50 hover:opacity-100'
                          }`}
                          title="Pin di atas"
                        >
                          <Star className={`w-3.5 h-3.5 ${app.is_pinned ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await commands.deleteAppShortcut(app.id);
                            await refreshBootstrap();
                          }}
                          className="p-1 rounded opacity-50 hover:opacity-100 hover:text-rose-600 cursor-pointer"
                          title="Hapus dari daftar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
