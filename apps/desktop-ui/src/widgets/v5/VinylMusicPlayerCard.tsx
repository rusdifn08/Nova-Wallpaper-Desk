import React from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Disc3, FolderOpen, Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

export const VinylMusicPlayerCard: React.FC = () => {
  const audio = useMochiStore((s) => s.audio);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const tracks = audio?.local_playlist ?? [];
  const matchedIdx = audio?.local_current_track
    ? tracks.findIndex(
        (t) => t.name === audio.local_current_track || t.path === audio.local_current_track,
      )
    : -1;
  const currentIdx = matchedIdx >= 0 ? matchedIdx : 0;
  const activeTrack = tracks[currentIdx] ?? null;
  const isPlaying = audio?.local_playing ?? false;
  const masterVol = audio?.master_volume ?? 0.65;

  const pickFolder = async () => {
    const selected = await openDialog({
      directory: true,
      multiple: false,
      title: 'Pilih Folder Musik Lokal (MP3 / FLAC / OGG / WAV)',
    });
    if (typeof selected === 'string' && selected.length > 0) {
      await commands.scanLocalMusic(selected);
      await refreshBootstrap();
    }
  };

  const stepTrack = async (delta: number) => {
    if (tracks.length === 0) return;
    const nextIdx = (currentIdx + delta + tracks.length) % tracks.length;
    await commands.playLocalMusicIndex(nextIdx);
    await refreshBootstrap();
  };

  return (
    <div className="h-full w-full p-3 flex flex-col justify-between gap-2 text-[#F4F5F8]">
      <div className="flex items-center gap-3 min-w-0">
        {/* Turntable Vinyl Platter */}
        <div
          className={`nova-vinyl-disc w-14 h-14 rounded-full shrink-0 flex items-center justify-center border border-white/15 ${
            isPlaying ? 'is-spinning' : ''
          }`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#111319] border border-amber-200/70" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] font-bold uppercase tracking-widest text-amber-400">
              {isPlaying ? 'Sedang Diputar' : tracks.length > 0 ? 'Siap Putar' : 'Dek Vinyl Lokal'}
            </span>
            <button
              type="button"
              onClick={pickFolder}
              title="Pilih folder musik lokal"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-semibold cursor-pointer"
            >
              <FolderOpen className="w-3 h-3 text-amber-300" />
              <span>Folder</span>
            </button>
          </div>
          <div className="mt-1 text-xs font-bold truncate">
            {activeTrack ? activeTrack.name : 'Pilih folder MP3 / FLAC Anda'}
          </div>
          <div className="text-[10px] text-zinc-400 truncate">
            {tracks.length > 0
              ? `Trek ${currentIdx + 1} dari ${tracks.length} • .${activeTrack?.extension ?? 'audio'}`
              : 'Mendukung MP3, WAV, FLAC, OGG offline'}
          </div>
        </div>
      </div>

      {/* Playback Transport + Master Volume */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/10">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={tracks.length === 0}
            onClick={() => stepTrack(-1)}
            title="Sebelumnya"
            className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 disabled:opacity-35 cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={async () => {
              if (tracks.length === 0) {
                await pickFolder();
                return;
              }
              await commands.toggleLocalMusic();
              await refreshBootstrap();
            }}
            title={isPlaying ? 'Jeda' : 'Putar'}
            className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1 hover:bg-amber-400 active:scale-95 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{tracks.length === 0 ? 'Pilih' : isPlaying ? 'Jeda' : 'Putar'}</span>
          </button>
          <button
            type="button"
            disabled={tracks.length === 0}
            onClick={() => stepTrack(1)}
            title="Berikutnya"
            className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 disabled:opacity-35 cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-1 max-w-[110px]">
          <Volume2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={masterVol}
            onChange={(e) => {
              void commands.setAudioMasterVolume(Number(e.target.value));
            }}
            className="w-full accent-amber-400 cursor-pointer"
          />
        </div>
      </div>

      {tracks.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto mochi-scroll pt-0.5">
          {tracks.slice(0, 8).map((t, i) => (
            <button
              key={t.path}
              type="button"
              onClick={async () => {
                await commands.playLocalMusicIndex(i);
                await refreshBootstrap();
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] whitespace-nowrap cursor-pointer ${
                i === currentIdx ? 'bg-amber-500/25 text-amber-300 font-bold' : 'bg-white/6 text-zinc-300 hover:bg-white/14'
              }`}
            >
              <Disc3 className="w-2.5 h-2.5 shrink-0" />
              <span className="max-w-[90px] truncate">{t.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
