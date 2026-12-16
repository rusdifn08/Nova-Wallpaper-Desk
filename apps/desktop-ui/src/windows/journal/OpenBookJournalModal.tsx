import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Download, X } from 'lucide-react';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatReadableId(dateKey: string): string {
  const [y, m, day] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, day || 1);
  return `${DAYS_ID[dt.getDay()]}, ${day} ${MONTHS_ID[(m || 1) - 1]} ${y}`;
}

const MOOD_FACES = [
  { score: 5, sticker: 'joy', label: 'Senang', eyes: 'happy', mouth: 'big_smile', color: '#FF9EBB' },
  { score: 4, sticker: 'calm', label: 'Tenang', eyes: 'soft', mouth: 'smile', color: '#8CE99A' },
  { score: 3, sticker: 'neutral', label: 'Biasa', eyes: 'dot', mouth: 'flat', color: '#FFD43B' },
  { score: 2, sticker: 'tired', label: 'Lelah', eyes: 'droop', mouth: 'wavy', color: '#A5D8FF' },
  { score: 1, sticker: 'sad', label: 'Cemas', eyes: 'sad', mouth: 'frown', color: '#D0BFFF' },
];

export const OpenBookJournalModal: React.FC = () => {
  const { journalOpen, setJournalOpen, profile } = useMochiStore();
  const [dateKey, setDateKey] = useState(() => formatDateKey(new Date()));
  const [moodScore, setMoodScore] = useState<number | null>(null);
  const [moodSticker, setMoodSticker] = useState<string | null>(null);
  const [g1, setG1] = useState('');
  const [g2, setG2] = useState('');
  const [g3, setG3] = useState('');
  const [monthlyContent, setMonthlyContent] = useState('');
  const [story, setStory] = useState('');
  const [savedLabel, setSavedLabel] = useState('Tersimpan lokal ✓');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const yearMonth = dateKey.slice(0, 7);
  const monthIdx = Math.max(0, Number(dateKey.slice(5, 7)) - 1);
  const monthName = MONTHS_ID[monthIdx] || 'Bulan Ini';

  useEffect(() => {
    if (!journalOpen) return;
    commands.getJournalPage(dateKey).then((res) => {
      if (res.status === 'ok') {
        const p = res.data;
        setMoodScore(p.mood_score);
        setMoodSticker(p.mood_sticker);
        setG1(p.gratitude_1);
        setG2(p.gratitude_2);
        setG3(p.gratitude_3);
        setStory(p.story_content);
      }
    });
    commands.getMonthlyNote(yearMonth).then((res) => {
      if (res.status === 'ok') {
        setMonthlyContent(res.data.content);
      }
    });
  }, [journalOpen, dateKey, yearMonth]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && journalOpen) {
        setJournalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [journalOpen, setJournalOpen]);

  const scheduleAutoSave = (
    nextMoodScore: number | null,
    nextSticker: string | null,
    ng1: string,
    ng2: string,
    ng3: string,
    nextStory: string,
    nextMonthly: string,
  ) => {
    setSavedLabel('Menyimpan...');
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      await commands.upsertJournalPage({
        entry_date: dateKey,
        mood_score: nextMoodScore,
        mood_sticker: nextSticker,
        gratitude_1: ng1,
        gratitude_2: ng2,
        gratitude_3: ng3,
        story_content: nextStory,
        ribbon_color_hex: null,
      });
      await commands.upsertMonthlyNote(yearMonth, nextMonthly);
      setSavedLabel('Tersimpan lokal ✓');
    }, 350);
  };

  const shiftDay = (delta: number) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, (d || 1) + delta);
    commands.playUiSfx('page_flip');
    setDateKey(formatDateKey(dt));
  };

  const handleExportMd = async () => {
    const path = await saveDialog({
      defaultPath: `mochidesk-jurnal-${yearMonth}.md`,
      filters: [{ name: 'Markdown', extensions: ['md'] }],
    });
    if (path) {
      await commands.exportMonthlyJournalMarkdown(yearMonth, path);
      setSavedLabel('Diekspor ke .md ✓');
    }
  };

  const wordCount = story.trim() ? story.trim().split(/\s+/).length : 0;

  return (
    <AnimatePresence>
      {journalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(20, 16, 18, 0.42)', backdropFilter: 'blur(6px)' }}
          onClick={() => setJournalOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.94, y: 14, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[920px] min-h-[540px] rounded-[24px] p-2 shadow-2xl grid grid-cols-1 md:grid-cols-2 overflow-visible"
            style={{
              background: '#6B4C3B',
              border: '3px solid #3B2B25',
            }}
          >
            {/* Swaying Bookmark Ribbon SVG on Top-Right */}
            <motion.div
              animate={{ rotate: [-2, 2, -2] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
              className="absolute -top-3 right-12 z-20 pointer-events-none origin-top"
            >
              <svg width="26" height="54" viewBox="0 0 26 54" fill="none">
                <path d="M2 0 H24 V50 L13 39 L2 50 Z" fill="var(--accent-primary)" stroke="#3B2B25" strokeWidth="1.8" />
              </svg>
            </motion.div>

            {/* Close button */}
            <button
              type="button"
              onClick={() => setJournalOpen(false)}
              className="absolute -top-3 -right-3 z-30 w-8 h-8 rounded-full bg-white text-[#3B2B25] border-2 border-[#3B2B25] flex items-center justify-center shadow-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* LEFT PAGE: Structured Reflection */}
            <div
              className="mochi-ruled-paper rounded-l-[18px] p-6 flex flex-col justify-between relative border-r border-[#C8B8A6]"
              style={{
                boxShadow: 'inset -18px 0 26px -16px rgba(59, 43, 37, 0.22)',
              }}
            >
              <div className="flex flex-col gap-3">
                {/* Date + Page Flip Nav */}
                <div className="flex items-center justify-between gap-2 pb-1">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#8C6A58]">
                      Jurnal {profile?.display_name || 'Mochi Friend'}
                    </div>
                    <h2 className="text-lg font-extrabold text-[#3B2B25]" style={{ fontFamily: 'var(--font-display)' }}>
                      {formatReadableId(dateKey)}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => shiftDay(-1)}
                      className="p-1.5 rounded-lg bg-[#F5EBE0] hover:bg-[#EADBC8] text-[#3B2B25] cursor-pointer"
                      title="Kemarin"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateKey(formatDateKey(new Date()))}
                      className="px-2 py-1 rounded-lg bg-[#F5EBE0] hover:bg-[#EADBC8] text-[11px] font-bold text-[#3B2B25] cursor-pointer"
                    >
                      Hari ini
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftDay(1)}
                      className="p-1.5 rounded-lg bg-[#F5EBE0] hover:bg-[#EADBC8] text-[#3B2B25] cursor-pointer"
                      title="Besok"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 5 Mood Face Buttons */}
                <div>
                  <div className="text-xs font-bold text-[#6E5346] mb-1.5">
                    gimana perasaanmu hari ini?
                  </div>
                  <div className="flex items-center gap-2">
                    {MOOD_FACES.map((m) => {
                      const active = moodScore === m.score;
                      return (
                        <motion.button
                          key={m.score}
                          type="button"
                          whileHover={{ scale: 1.12 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => {
                            setMoodScore(m.score);
                            setMoodSticker(m.sticker);
                            scheduleAutoSave(m.score, m.sticker, g1, g2, g3, story, monthlyContent);
                          }}
                          className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl cursor-pointer transition-all ${
                            active ? 'ring-2 ring-[var(--accent-primary)] bg-white shadow-sm' : 'opacity-75 hover:opacity-100'
                          }`}
                          title={m.label}
                        >
                          <svg width="30" height="30" viewBox="0 0 32 32">
                            <circle cx="16" cy="16" r="14" fill={m.color} stroke="#3B2B25" strokeWidth="1.8" />
                            <circle cx="11.5" cy="13.5" r="1.6" fill="#3B2B25" />
                            <circle cx="20.5" cy="13.5" r="1.6" fill="#3B2B25" />
                            {m.score >= 4 ? (
                              <path d="M11 19 Q16 24 21 19" stroke="#3B2B25" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                            ) : m.score === 3 ? (
                              <line x1="12" y1="20" x2="20" y2="20" stroke="#3B2B25" strokeWidth="1.8" strokeLinecap="round" />
                            ) : (
                              <path d="M11 22 Q16 18 21 22" stroke="#3B2B25" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                            )}
                          </svg>
                          <span className="text-[9px] font-bold text-[#5E473C]">{m.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* 3 Gratitude Lines */}
                <div className="mt-1">
                  <div className="text-xs font-bold text-[#6E5346]">aku bersyukur untuk...</div>
                  {[
                    { val: g1, set: setG1, idx: 1 },
                    { val: g2, set: setG2, idx: 2 },
                    { val: g3, set: setG3, idx: 3 },
                  ].map((row) => (
                    <div key={row.idx} className="flex items-center gap-2 h-[32px]">
                      <span className="text-xs font-bold text-[var(--accent-primary)]">{row.idx}.</span>
                      <input
                        value={row.val}
                        onChange={(e) => {
                          const v = e.target.value;
                          row.set(v);
                          scheduleAutoSave(
                            moodScore,
                            moodSticker,
                            row.idx === 1 ? v : g1,
                            row.idx === 2 ? v : g2,
                            row.idx === 3 ? v : g3,
                            story,
                            monthlyContent,
                          );
                        }}
                        placeholder="hal kecil yang bikin senang..."
                        className="flex-1 bg-transparent text-sm outline-none text-[#3B2B25] placeholder:text-[#B5A092]"
                      />
                    </div>
                  ))}
                </div>

                {/* Persistent Monthly Notes */}
                <div className="mt-2 pt-2 border-t border-dashed border-[#D3C1AF]">
                  <div className="text-xs font-bold text-[#6E5346] mb-1">
                    catatan bulan {monthName}
                  </div>
                  <textarea
                    rows={3}
                    value={monthlyContent}
                    onChange={(e) => {
                      const v = e.target.value;
                      setMonthlyContent(v);
                      scheduleAutoSave(moodScore, moodSticker, g1, g2, g3, story, v);
                    }}
                    placeholder={`Target & highlight bulan ${monthName}...`}
                    className="w-full bg-transparent text-sm resize-none outline-none leading-[32px] text-[#3B2B25] placeholder:text-[#B5A092]"
                  />
                </div>
              </div>
            </div>

            {/* RIGHT PAGE: Free Daily Story */}
            <div
              className="mochi-ruled-paper rounded-r-[18px] p-6 flex flex-col justify-between"
              style={{
                boxShadow: 'inset 18px 0 26px -16px rgba(59, 43, 37, 0.22)',
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="text-sm font-extrabold text-[#3B2B25]" style={{ fontFamily: 'var(--font-display)' }}>
                  cerita hari ini
                </div>
                <span className="text-[11px] font-semibold text-[#6B9080] flex items-center gap-1">
                  <Check className="w-3 h-3" /> {savedLabel}
                </span>
              </div>

              <textarea
                value={story}
                onChange={(e) => {
                  const v = e.target.value;
                  setStory(v);
                  scheduleAutoSave(moodScore, moodSticker, g1, g2, g3, v, monthlyContent);
                }}
                placeholder="tulis apa aja di sini..."
                className="flex-1 w-full bg-transparent text-sm resize-none outline-none leading-[32px] text-[#3B2B25] placeholder:text-[#B5A092] min-h-[380px]"
              />

              <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#D3C1AF] text-xs">
                <span className="text-[#8C6A58] tabular-nums">{wordCount} kata</span>
                <button
                  type="button"
                  onClick={handleExportMd}
                  className="px-3 py-1.5 rounded-xl bg-[#F5EBE0] hover:bg-[#EADBC8] text-[#3B2B25] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Ekspor Bulan Ini (.md)
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
