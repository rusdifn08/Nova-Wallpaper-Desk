import React, { useState } from 'react';
import { Check, Flag, Pencil } from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

export const FocusIntentionRibbon: React.FC = () => {
  const todayIntention = useMochiStore((s) => s.todayIntention);
  const checkin = useMochiStore((s) => s.checkin);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const currentText =
    todayIntention?.morning_intention ||
    checkin?.morning_intention ||
    'Selesaikan satu target paling berdampak hari ini';
  const completed = todayIntention?.intention_completed ?? false;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(currentText);

  const toggleDone = async () => {
    await commands.upsertTodayIntention(currentText, !completed);
    await refreshBootstrap();
  };

  const commitText = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim() || 'Selesaikan satu prioritas utama hari ini';
    await commands.upsertTodayIntention(cleaned, completed);
    await refreshBootstrap();
    setEditing(false);
  };

  return (
    <div className="h-full w-full px-3.5 py-2.5 flex flex-col justify-center gap-1.5 text-[#27221B]">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary,#D97706)]">
          <Flag className="w-3 h-3" />
          Niat Fokus Hari Ini
        </span>
        {!editing && (
          <button
            type="button"
            onClick={() => {
              setDraft(currentText);
              setEditing(true);
            }}
            title="Edit niat hari ini"
            className="p-1 rounded-md hover:bg-black/8 text-[#57534E] cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={commitText} className="flex items-center gap-1.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoFocus
            placeholder="Apa satu hal terpenting hari ini?"
            className="flex-1 min-w-0 rounded-lg border border-amber-900/20 bg-white/85 px-2.5 py-1 text-xs font-medium text-[#27221B] outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="submit"
            className="px-2.5 py-1 rounded-lg bg-[var(--accent-primary,#E05A47)] text-white text-[11px] font-bold cursor-pointer"
          >
            Simpan
          </button>
        </form>
      ) : (
        <div className="flex items-start gap-2.5">
          <button
            type="button"
            onClick={toggleDone}
            title={completed ? 'Tandai belum selesai' : 'Tandai target utama tercapai!'}
            className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              completed
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'border-amber-900/35 bg-white/75 hover:border-[var(--accent-primary)]'
            }`}
          >
            {completed && <Check className="w-3 h-3 stroke-[3]" />}
          </button>
          <p
            onClick={() => {
              setDraft(currentText);
              setEditing(true);
            }}
            className={`text-[12.5px] font-semibold leading-snug cursor-text ${
              completed ? 'line-through opacity-60' : ''
            }`}
          >
            {currentText}
          </p>
        </div>
      )}
    </div>
  );
};
