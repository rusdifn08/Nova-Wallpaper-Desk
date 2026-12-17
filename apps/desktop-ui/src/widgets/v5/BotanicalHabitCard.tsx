import React, { useState } from 'react';
import { Check, Flame, Pencil, Plus, Sprout, Trash2 } from 'lucide-react';
import { commands, type Habit } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

export const BotanicalHabitCard: React.FC = () => {
  const habits = useMochiStore((s) => s.habits);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const visibleHabits = habits.filter((h) => !h.is_archived);
  const doneCount = visibleHabits.filter((h) => h.today_completed).length;

  const handleToggle = async (h: Habit) => {
    await commands.logHabitToday(h.id, 1, false);
    await refreshBootstrap();
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await commands.createHabit(newTitle.trim(), 'boolean', 1, 'kali', '#10B981', null);
    await refreshBootstrap();
    setNewTitle('');
    setAdding(false);
  };

  const handleCommitEdit = async (h: Habit) => {
    const cleaned = editTitle.trim();
    if (cleaned && cleaned !== h.title) {
      await commands.updateHabitInline({
        id: h.id,
        title: cleaned,
        icon_name: null,
        color_hex: null,
        habit_type: null,
        target_value: null,
        unit_label: null,
      });
      await refreshBootstrap();
    }
    setEditingHabitId(null);
  };

  const handleDelete = async (id: string) => {
    await commands.deleteHabit(id);
    await refreshBootstrap();
  };

  return (
    <div className="h-full w-full p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--border-subtle)]/70">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          <Sprout className="w-3.5 h-3.5 shrink-0" />
          <span>Habit Harian ({doneCount}/{visibleHabits.length})</span>
        </span>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 text-[10.5px] font-bold cursor-pointer"
        >
          <Plus className="w-3 h-3" /> Tambah
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="flex items-center gap-1.5">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Misal: Baca 15 menit..."
            autoFocus
            className="flex-1 min-w-0 rounded-lg border border-emerald-600/30 bg-[var(--surface-interactive)] px-2.5 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
          >
            Simpan
          </button>
        </form>
      )}

      <div className="flex-1 overflow-y-auto mochi-scroll flex flex-col gap-1.5">
        {visibleHabits.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-[var(--text-muted)] py-4">
            Belum ada habit. Klik &ldquo;+ Tambah&rdquo; untuk mulai streak.
          </div>
        ) : (
          visibleHabits.map((h) => (
            <div
              key={h.id}
              className="group flex items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 bg-[var(--surface-interactive)]/75 hover:bg-[var(--surface-interactive)] transition-colors"
            >
              <button
                type="button"
                onClick={() => handleToggle(h)}
                className={`mt-0.5 w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-all ${
                  h.today_completed
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'border-emerald-600/45 hover:border-emerald-600'
                }`}
              >
                {h.today_completed && <Check className="w-3 h-3 stroke-[3]" />}
              </button>

              <div className="flex-1 min-w-0">
                {editingHabitId === h.id ? (
                  <input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onBlur={() => handleCommitEdit(h)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCommitEdit(h);
                      if (e.key === 'Escape') setEditingHabitId(null);
                    }}
                    autoFocus
                    className="w-full rounded border border-emerald-500 bg-white/90 px-1.5 py-0.5 text-xs text-slate-900 outline-none"
                  />
                ) : (
                  <span
                    onDoubleClick={() => {
                      setEditTitle(h.title);
                      setEditingHabitId(h.id);
                    }}
                    title="Klik 2x untuk ubah nama habit"
                    className={`block text-xs font-semibold leading-snug break-words cursor-text ${
                      h.today_completed ? 'line-through opacity-60' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {h.title}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  <Flame className="w-3 h-3 fill-current" />
                  {h.current_streak}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditTitle(h.title);
                    setEditingHabitId(h.id);
                  }}
                  title="Edit"
                  className="opacity-0 group-hover:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(h.id)}
                  title="Hapus habit"
                  className="opacity-0 group-hover:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
