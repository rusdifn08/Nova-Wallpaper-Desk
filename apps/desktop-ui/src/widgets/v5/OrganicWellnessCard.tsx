import React, { useEffect, useState } from 'react';
import { Activity, Droplets, Eye, Plus, Timer, Trash2 } from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

const RITUAL_TEMPLATES = [
  { title: 'Postur Tegak', kind: 'posture', icon: '🧘', target: 4, step: 1, unit: 'x', color: '#8B5CF6' },
  { title: 'Jalan Ringan', kind: 'movement', icon: '🚶', target: 3, step: 1, unit: 'sesi', color: '#10B981' },
  { title: 'Teh / Vitamin', kind: 'supplement', icon: '🍵', target: 2, step: 1, unit: 'x', color: '#F59E0B' },
  { title: 'Istirahat Mata', kind: 'eye_care', icon: '👀', target: 6, step: 1, unit: 'x', color: '#06B6D4' },
];

export const OrganicWellnessCard: React.FC = () => {
  const wellness = useMochiStore((s) => s.wellness);
  const rituals = useMochiStore((s) => s.wellnessRituals);
  const profile = useMochiStore((s) => s.profile);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(wellness?.water_goal_ml ?? 2000));
  const [addingRitual, setAddingRitual] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [guided, setGuided] = useState<{ kind: 'stretch' | 'eye_care'; left: number } | null>(null);

  useEffect(() => {
    if (!guided) return;
    const timer = window.setInterval(() => {
      setGuided((cur) => {
        if (!cur) return null;
        if (cur.left <= 1) {
          void commands
            .logWellness(cur.kind, cur.kind === 'stretch' ? 30 : 20)
            .then(() => refreshBootstrap());
          return null;
        }
        return { ...cur, left: cur.left - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [guided?.kind, refreshBootstrap]);

  const waterMl = wellness?.water_today_ml ?? 0;
  const goalMl = Math.max(500, wellness?.water_goal_ml ?? profile?.daily_water_goal_ml ?? 2000);
  const pct = Math.min(100, Math.round((waterMl / goalMl) * 100));

  const addWater = async (ml: number) => {
    await commands.logWellness('water', ml);
    await commands.playUiSfx('water_drop');
    await refreshBootstrap();
  };

  const commitWaterGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(goalDraft, 10);
    if (Number.isFinite(parsed) && parsed >= 500 && parsed <= 6000) {
      await commands.updateUserProfile(null, null, null, parsed);
      await refreshBootstrap();
    }
    setEditingGoal(false);
  };

  const handleAddTemplate = async (tpl: (typeof RITUAL_TEMPLATES)[number]) => {
    await commands.upsertWellnessRitual({
      id: null,
      title: tpl.title,
      ritual_kind: tpl.kind,
      icon_key: tpl.icon,
      color_hex: tpl.color,
      daily_target: tpl.target,
      step_increment: tpl.step,
      unit_label: tpl.unit,
      reminder_interval_min: null,
      is_enabled: true,
    });
    await refreshBootstrap();
    setAddingRitual(false);
  };

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    await commands.upsertWellnessRitual({
      id: null,
      title: customTitle.trim(),
      ritual_kind: 'custom',
      icon_key: '✨',
      color_hex: '#0EA5E9',
      daily_target: 3,
      step_increment: 1,
      unit_label: 'x',
      reminder_interval_min: null,
      is_enabled: true,
    });
    await refreshBootstrap();
    setCustomTitle('');
    setAddingRitual(false);
  };

  return (
    <div className="relative h-full w-full p-3 flex flex-col justify-between gap-2 overflow-hidden">
      {/* Subtle organic animated wave fill at bottom */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 transition-all duration-500 overflow-hidden opacity-20"
        style={{ height: `${Math.max(12, pct)}%` }}
      >
        <svg
          viewBox="0 0 400 40"
          preserveAspectRatio="none"
          className="w-[200%] h-4 text-sky-400 fill-current nova-water-wave"
        >
          <path d="M0 16 Q 50 0 100 16 T 200 16 T 300 16 T 400 16 L 400 40 L 0 40 Z" />
        </svg>
        <div className="w-full h-full bg-sky-400" />
      </div>

      {/* Header + Hydration Hero */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-xl bg-sky-500/14 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
            <Droplets className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-baseline gap-1 font-mono tabular-nums">
              <span className="text-base font-black text-[var(--text-primary)]">{waterMl}</span>
              <span className="text-[11px] text-[var(--text-muted)]">/</span>
              {editingGoal ? (
                <form onSubmit={commitWaterGoal} className="inline-flex">
                  <input
                    type="number"
                    min={500}
                    max={6000}
                    step={100}
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    onBlur={commitWaterGoal}
                    autoFocus
                    className="w-14 rounded border border-sky-500 bg-white px-1 text-[11px] font-bold text-slate-900 outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setGoalDraft(String(goalMl));
                    setEditingGoal(true);
                  }}
                  title="Klik untuk ubah target air harian (ml)"
                  className="text-[11px] font-bold text-[var(--text-secondary)] hover:text-sky-600 underline decoration-dotted cursor-pointer"
                >
                  {goalMl} ml
                </button>
              )}
            </div>
            <div className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
              Hidrasi {pct}% tercapai
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {[150, 250, 500].map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => void addWater(ml)}
              className={`px-1.5 py-1 rounded-lg text-[10px] font-bold shadow-xs active:scale-95 cursor-pointer ${
                ml === 250
                  ? 'bg-sky-500 text-white hover:bg-sky-600'
                  : 'bg-sky-500/15 text-sky-600 dark:text-sky-300 hover:bg-sky-500/25'
              }`}
              title={`Catat minum +${ml}ml`}
            >
              +{ml}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setAddingRitual((v) => !v)}
            title="Tambah ritual sehat"
            className="p-1 rounded-lg bg-[var(--surface-interactive)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Quick Guided Stretch / Eye-Rest Bar */}
      {guided ? (
        <div className="relative z-10 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Timer className="w-3.5 h-3.5 animate-pulse" />
            {guided.kind === 'stretch' ? 'Peregangan Bahu' : 'Istirahat Mata 20-20-20'} · {guided.left}d
          </span>
          <button
            type="button"
            onClick={() => setGuided(null)}
            className="px-1.5 py-0.5 rounded bg-[var(--surface-widget)] text-[9.5px] text-[var(--text-secondary)] cursor-pointer"
          >
            Batal
          </button>
        </div>
      ) : (
        <div className="relative z-10 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setGuided({ kind: 'stretch', left: 20 })}
            className="px-2 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex items-center justify-center gap-1 hover:bg-emerald-500/20 cursor-pointer"
          >
            <Activity className="w-3 h-3" /> Stretch 20d
          </button>
          <button
            type="button"
            onClick={() => setGuided({ kind: 'eye_care', left: 20 })}
            className="px-2 py-1 rounded-lg bg-cyan-500/12 border border-cyan-500/25 text-cyan-700 dark:text-cyan-300 text-[10px] font-bold flex items-center justify-center gap-1 hover:bg-cyan-500/20 cursor-pointer"
          >
            <Eye className="w-3 h-3" /> Mata 20d
          </button>
        </div>
      )}

      {/* Custom & Preset Rituals Strip */}
      {addingRitual ? (
        <div className="relative z-10 flex flex-col gap-1.5 rounded-xl bg-[var(--surface-interactive)]/90 p-2">
          <div className="flex flex-wrap gap-1">
            {RITUAL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.title}
                type="button"
                onClick={() => handleAddTemplate(tpl)}
                className="px-2 py-0.5 rounded-full bg-white/80 dark:bg-black/30 text-[10px] font-semibold hover:bg-sky-500 hover:text-white cursor-pointer"
              >
                {tpl.icon} {tpl.title}
              </button>
            ))}
          </div>
          <form onSubmit={handleAddCustom} className="flex items-center gap-1">
            <input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Atau tulis ritual baru..."
              className="flex-1 min-w-0 rounded-md border border-black/15 bg-white px-2 py-1 text-[11px] text-slate-900 outline-none"
            />
            <button
              type="submit"
              className="px-2 py-1 rounded-md bg-sky-500 text-white text-[10.5px] font-bold cursor-pointer"
            >
              Simpan
            </button>
          </form>
        </div>
      ) : (
        <div className="relative z-10 flex-1 overflow-y-auto mochi-scroll grid grid-cols-2 gap-1.5 content-start">
          {rituals.map((r) => (
            <div
              key={r.id}
              className="group flex items-center justify-between gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-interactive)] px-2 py-1.5 text-[10.5px]"
            >
              <button
                type="button"
                onClick={async () => {
                  await commands.logWellnessRitualStep(r.id, r.step_increment);
                  await refreshBootstrap();
                }}
                title={`Catat +${r.step_increment} ${r.unit_label}`}
                className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span className="shrink-0">{r.icon_key || '💧'}</span>
                <span className="truncate font-semibold text-[var(--text-primary)]">{r.title}</span>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-mono text-[10px] font-bold text-[var(--text-secondary)] tabular-nums">
                  {Math.round(r.recorded_value)}/{Math.round(r.daily_target)}
                </span>
                {!r.is_builtin && (
                  <button
                    type="button"
                    onClick={async () => {
                      await commands.deleteWellnessRitual(r.id);
                      await refreshBootstrap();
                    }}
                    title="Hapus ritual"
                    className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
