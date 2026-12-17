import React, { useState } from 'react';
import { Check, Plus, Sliders, Volume2 } from 'lucide-react';
import { commands, type SoundTrackConfig } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

const AMBIENT_CHANNELS: { id: string; label: string; emoji: string }[] = [
  { id: 'rain', label: 'Hujan', emoji: '🌧️' },
  { id: 'cafe', label: 'Kafe', emoji: '☕' },
  { id: 'brown_noise', label: 'Brown Noise', emoji: '🌊' },
  { id: 'fireplace', label: 'Perapian', emoji: '🔥' },
  { id: 'forest', label: 'Hutan', emoji: '🌲' },
  { id: 'keyboard', label: 'Ketik Mekanik', emoji: '⌨️' },
];

export const AnalogSoundMixerCard: React.FC = () => {
  const audio = useMochiStore((s) => s.audio);
  const presets = useMochiStore((s) => s.soundPresets);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const [savingPreset, setSavingPreset] = useState(false);
  const [presetName, setPresetName] = useState('');

  const masterVol = audio?.master_volume ?? 0.65;
  const activeTracks = audio?.tracks ?? [];

  const getTrackVol = (id: string) =>
    activeTracks.find((t) => t.track_id === id)?.vol ?? 0;

  const setChannelVol = async (id: string, vol: number) => {
    const existing = activeTracks.find((t) => t.track_id === id);
    await commands.setAudioTrack({
      track_id: id,
      vol: Math.max(0, Math.min(1, vol)),
      pan: existing?.pan ?? 0,
      lowpass: existing?.lowpass ?? false,
    });
    await refreshBootstrap();
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    const tracksToSave: SoundTrackConfig[] = AMBIENT_CHANNELS.map((c) => ({
      track_id: c.id,
      vol: getTrackVol(c.id),
      pan: 0,
      lowpass: false,
    }));
    await commands.saveSoundPreset(presetName.trim(), masterVol, tracksToSave);
    await refreshBootstrap();
    setPresetName('');
    setSavingPreset(false);
  };

  return (
    <div className="h-full w-full p-3 flex flex-col justify-between gap-2 text-[#F3F4F6]">
      {/* Console Header + Master Slider */}
      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
        <div className="flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-200">
            Konsol Suara
          </span>
        </div>
        <div className="flex items-center gap-1.5 w-28">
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
            className="w-full accent-emerald-400 cursor-pointer"
          />
        </div>
      </div>

      {/* Preset Chips + Save Preset */}
      {savingPreset ? (
        <form onSubmit={handleSavePreset} className="flex items-center gap-1">
          <input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Nama mix suara..."
            autoFocus
            className="flex-1 min-w-0 rounded-md bg-white/10 border border-white/20 px-2 py-1 text-[11px] text-white outline-none"
          />
          <button
            type="submit"
            className="p-1.5 rounded-md bg-emerald-500 text-slate-950 font-bold cursor-pointer"
          >
            <Check className="w-3 h-3" />
          </button>
        </form>
      ) : (
        <div className="flex items-center gap-1 overflow-x-auto mochi-scroll pb-0.5">
          {presets.slice(0, 6).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={async () => {
                await commands.applySoundPreset(p.master_volume, p.tracks);
                await refreshBootstrap();
              }}
              className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-emerald-500 hover:text-slate-950 text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors"
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSavingPreset(true)}
            title="Simpan racikan mixer saat ini"
            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/35 text-[10px] font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-2.5 h-2.5" /> Preset
          </button>
        </div>
      )}

      {/* Channel Faders */}
      <div className="flex-1 overflow-y-auto mochi-scroll flex flex-col gap-1.5">
        {AMBIENT_CHANNELS.map((ch) => {
          const vol = getTrackVol(ch.id);
          const on = vol > 0.02;
          return (
            <div key={ch.id} className="flex items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => setChannelVol(ch.id, on ? 0 : 0.55)}
                className="flex items-center gap-1.5 w-24 shrink-0 text-left cursor-pointer"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    on ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-zinc-600'
                  }`}
                />
                <span className="truncate font-medium">{ch.emoji} {ch.label}</span>
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={vol}
                onChange={(e) => setChannelVol(ch.id, Number(e.target.value))}
                className="flex-1 accent-emerald-400 cursor-pointer"
              />
              <span className="w-7 text-right font-mono text-[10px] text-zinc-400 tabular-nums">
                {Math.round(vol * 100)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
