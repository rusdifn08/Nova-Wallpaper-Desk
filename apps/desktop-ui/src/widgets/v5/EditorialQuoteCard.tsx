import React, { useState } from 'react';
import { Check, Pencil, Plus, RefreshCw } from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

export const EditorialQuoteCard: React.FC = () => {
  const quotes = useMochiStore((s) => s.posterQuotes);
  const profile = useMochiStore((s) => s.profile);
  const prefs = useMochiStore((s) => s.cardVisualPrefs);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);

  const [idx, setIdx] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draftQuote, setDraftQuote] = useState('');
  const [draftAuthor, setDraftAuthor] = useState('');
  const [saving, setSaving] = useState(false);

  const currentPref = prefs.find((p) => p.widget_type === 'poster_quote')?.style_variant ?? 'editorial_serif';

  const activeQuote =
    quotes.length > 0
      ? quotes[idx % quotes.length]
      : {
          id: 'default',
          quote_text: profile?.poster_quote || 'Tenang dalam proses, tajam dalam eksekusi.',
          author_label: profile?.poster_quote_line_2 || 'Catatan Studio',
        };

  const openEditor = () => {
    setDraftQuote(activeQuote.quote_text);
    setDraftAuthor(activeQuote.author_label || '');
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftQuote.trim();
    if (!cleaned || saving) return;
    setSaving(true);
    try {
      await commands.addPosterQuote(cleaned, draftAuthor.trim() || 'Refleksi Harian');
      await refreshBootstrap();
      setIdx(0);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const cycleVariant = async () => {
    const order = ['editorial_serif', 'warm_italic', 'mono_typewriter'];
    const next = order[(order.indexOf(currentPref) + 1) % order.length];
    await commands.setCardVisualPref('poster_quote', next, '{}');
    await refreshBootstrap();
  };

  return (
    <div className="relative h-full w-full p-3.5 flex flex-col justify-between gap-2 text-[#1E242E]">
      {editing ? (
        <form onSubmit={handleSave} className="flex flex-col gap-1.5 h-full justify-between">
          <textarea
            value={draftQuote}
            onChange={(e) => setDraftQuote(e.target.value)}
            rows={2}
            autoFocus
            placeholder="Tulis kutipan semangatmu..."
            className="w-full resize-none rounded-md border border-[#1E242E]/20 bg-white/80 px-2 py-1 text-xs font-medium text-[#1E242E] outline-none focus:border-[var(--accent-primary)]"
          />
          <div className="flex items-center gap-1.5">
            <input
              value={draftAuthor}
              onChange={(e) => setDraftAuthor(e.target.value)}
              placeholder="Sumber / Penulis"
              className="flex-1 min-w-0 rounded-md border border-[#1E242E]/20 bg-white/80 px-2 py-1 text-[11px] text-[#1E242E] outline-none"
            />
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-2 py-1 rounded-md text-[10.5px] font-semibold text-[#64748B] hover:bg-black/5 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-2 py-1 rounded-md bg-[var(--accent-primary,#E05A47)] text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3 h-3" /> Simpan
            </button>
          </div>
        </form>
      ) : (
        <>
          <div
            onClick={openEditor}
            title="Klik untuk tulis atau edit kutipan"
            className="flex-1 flex flex-col justify-center cursor-text pr-4"
          >
            <p
              className={`leading-snug text-[#1F242C] ${
                currentPref === 'mono_typewriter'
                  ? 'font-mono text-[12px]'
                  : currentPref === 'warm_italic'
                  ? 'italic font-serif text-[13.5px]'
                  : 'font-serif text-[13px] font-semibold'
              }`}
            >
              “{activeQuote.quote_text}”
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-black/10">
            <button
              type="button"
              onClick={openEditor}
              className="text-[10.5px] font-semibold text-[#64748B] hover:text-[#1F242C] flex items-center gap-1 truncate cursor-pointer"
            >
              <Pencil className="w-2.5 h-2.5 shrink-0 opacity-70" />
              <span className="truncate">— {activeQuote.author_label || 'Studio'}</span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {quotes.length > 1 && (
                <button
                  type="button"
                  onClick={() => setIdx((n) => n + 1)}
                  title="Kutipan berikutnya"
                  className="p-1 rounded-md hover:bg-black/8 text-[#475569] cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={cycleVariant}
                title="Ganti gaya tipografi"
                className="px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase tracking-wider bg-black/5 hover:bg-black/10 text-[#475569] cursor-pointer"
              >
                Aa
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftQuote('');
                  setDraftAuthor('');
                  setEditing(true);
                }}
                title="Tambah kutipan baru"
                className="p-1 rounded-md bg-[var(--accent-primary,#E05A47)]/12 text-[var(--accent-primary,#E05A47)] hover:bg-[var(--accent-primary,#E05A47)]/22 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
