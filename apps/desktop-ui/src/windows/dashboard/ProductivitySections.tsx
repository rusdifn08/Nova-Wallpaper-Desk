import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Circle,
  Droplets,
  Flame,
  FolderOpen,
  Music,
  Pin,
  Play,
  Plus,
  Search,
  Snowflake,
  Sparkles,
  StickyNote,
  Trash2,
  Volume2,
  Wind,
} from 'lucide-react';
import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog';
import {
  commands,
  type AnalyticsSummary,
  type AppActivityHourly,
  type SearchResult,
  type SoundTrackConfig,
} from '../../bindings';
import {
  savePopupPrefs,
  usePopupPrefs,
  type PopupDeliveryMode,
} from '../../components/ui/AutoDismissToastCard';
import { useMochiStore } from '../../store/useMochiStore';
import { GuidedBreathingModal } from '../../widgets/WallpaperWidgets';

// ============================================================================
// 1. TASKS, RPG QUESTS & 5-COLUMN KANBAN
// ============================================================================
export const TasksKanbanSection: React.FC = () => {
  const { tasks, projects } = useMochiStore();
  const [view, setView] = useState<'kanban' | 'quests'>('kanban');
  const [nlpInput, setNlpInput] = useState('');

  const columns = [
    { key: 'backlog', label: 'Backlog', wip: 12 },
    { key: 'todo', label: 'To Do', wip: 8 },
    { key: 'in_progress', label: 'In Progress', wip: 3 },
    { key: 'review', label: 'Review', wip: 4 },
    { key: 'done', label: 'Done', wip: 99 },
  ];

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlpInput.trim()) return;
    await commands.quickCaptureTask(nlpInput.trim());
    setNlpInput('');
  };

  const moveTask = async (id: string, status: string) => {
    if (status === 'done') {
      await commands.completeTask(id);
    } else {
      await commands.updateTask({
        id,
        title: null,
        project_id: null,
        description_md: null,
        status,
        priority: null,
        quest_type: null,
        estimated_pomodoros: null,
        due_at: null,
        scheduled_start_at: null,
        scheduled_end_at: null,
        recurrence_rule: null,
        sort_order: null,
      });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleQuickAdd} className="flex-1 min-w-[280px] flex gap-2">
          <input
            value={nlpInput}
            onChange={(e) => setNlpInput(e.target.value)}
            placeholder="NLP Quick-Capture: e.g. Fix API auth #deep @rust !high tomorrow 15:00 ~3pomo"
            className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--surface-widget)] border border-[var(--border-subtle)] text-sm outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Quest
          </button>
        </form>

        <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--surface-interactive)]">
          <button
            type="button"
            onClick={() => setView('kanban')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
              view === 'kanban' ? 'bg-[var(--accent-primary)] text-white' : ''
            }`}
          >
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => setView('quests')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
              view === 'quests' ? 'bg-[var(--accent-primary)] text-white' : ''
            }`}
          >
            RPG Quests
          </button>
        </div>
      </div>

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {columns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            const overWip = colTasks.length > col.wip;
            return (
              <div
                key={col.key}
                className="mochi-widget-surface p-3 flex flex-col gap-2 min-h-[380px]"
              >
                <div className="flex items-center justify-between text-xs font-bold pb-1 border-b border-[var(--border-subtle)]">
                  <span>{col.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] tabular-nums ${
                      overWip ? 'bg-[var(--status-danger)] text-white' : 'bg-[var(--surface-interactive)]'
                    }`}
                  >
                    {colTasks.length}{col.wip < 99 ? `/${col.wip}` : ''}
                  </span>
                </div>

                <div className="flex-1 flex flex-col gap-2 overflow-y-auto mochi-scroll">
                  {colTasks.map((t) => {
                    const proj = projects.find((p) => p.id === t.project_id);
                    return (
                      <div
                        key={t.id}
                        className="p-2.5 rounded-xl bg-[var(--surface-widget-elevated)] border border-[var(--border-subtle)] flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className={`text-xs font-semibold ${t.status === 'done' ? 'line-through opacity-60' : ''}`}>
                            {t.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => commands.deleteTask(t.id)}
                            className="opacity-40 hover:opacity-100 text-[var(--status-danger)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1 text-[10px]">
                          <span className="px-1.5 py-0.5 rounded-md bg-[var(--surface-interactive)] font-bold">
                            P{t.priority}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-[var(--surface-interactive)] tabular-nums">
                            🍅 {t.completed_pomodoros}/{t.estimated_pomodoros}
                          </span>
                          {proj && (
                            <span
                              className="px-1.5 py-0.5 rounded-md text-white font-semibold"
                              style={{ background: proj.color_hex }}
                            >
                              {proj.name}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-1">
                          <select
                            value={t.status}
                            onChange={(e) => moveTask(t.id, e.target.value)}
                            className="text-[10px] px-1.5 py-0.5 rounded-md bg-[var(--surface-interactive)] outline-none"
                          >
                            {columns.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                          {t.status !== 'done' && (
                            <button
                              type="button"
                              onClick={() => commands.startPomodoro('pomodoro', null, t.id, t.title)}
                              className="px-2 py-0.5 rounded-md bg-[var(--accent-primary)] text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Play className="w-2.5 h-2.5 fill-current" /> Focus
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tasks.filter((t) => t.status !== 'done').map((t) => (
            <div key={t.id} className="mochi-widget-surface p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => commands.completeTask(t.id)}
                  className="text-[var(--accent-primary)] hover:scale-110 cursor-pointer"
                >
                  <Circle className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{t.title}</div>
                  <div className="text-xs text-[var(--text-secondary)]">
                    {t.quest_type.toUpperCase()} QUEST · Reward: +{t.priority === 1 ? 30 : t.priority === 2 ? 20 : 15} Coins
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => commands.startPomodoro('pomodoro', null, t.id, t.title)}
                className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                Focus
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. TIME-BLOCKING PLANNER + .ICS CALENDAR
// ============================================================================
export const TimeBlockingSection: React.FC = () => {
  const { tasks } = useMochiStore();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const hours = Array.from({ length: 18 }, (_, i) => i + 6);
  const currentHour = new Date().getHours();

  const assignHour = async (taskId: string, hour: number) => {
    const start = new Date();
    start.setHours(hour, 0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    await commands.updateTask({
      id: taskId,
      title: null,
      project_id: null,
      description_md: null,
      status: null,
      priority: null,
      quest_type: null,
      estimated_pomodoros: null,
      due_at: null,
      scheduled_start_at: start.getTime(),
      scheduled_end_at: end.getTime(),
      recurrence_rule: null,
      sort_order: null,
    });
  };

  const unscheduled = tasks.filter((t) => t.status !== 'done' && !t.scheduled_start_at);

  const exportIcs = async () => {
    const path = await saveDialog({
      defaultPath: 'mochidesk-schedule.ics',
      filters: [{ name: 'iCalendar', extensions: ['ics'] }],
    });
    if (path) {
      await commands.exportIcsFile(path);
      setStatusMsg(`Exported .ics to ${path}`);
    }
  };

  const importIcs = async () => {
    const path = await openDialog({
      multiple: false,
      filters: [{ name: 'iCalendar', extensions: ['ics'] }],
    });
    if (typeof path === 'string') {
      const res = await commands.importIcsFile(path);
      if (res.status === 'ok') {
        setStatusMsg(`Imported ${res.data} calendar events into Tasks!`);
      }
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 text-sm font-bold">
          <CalendarClock className="w-4 h-4 text-[var(--accent-primary)]" /> Daily Time-Blocking (06:00 – 23:00)
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportIcs} className="px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold cursor-pointer">
            Export .ics
          </button>
          <button type="button" onClick={importIcs} className="px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer">
            Import .ics
          </button>
        </div>
      </div>

      {statusMsg && <div className="text-xs text-[var(--status-success)] font-medium">{statusMsg}</div>}

      <div className="mochi-widget-surface p-4 flex flex-col gap-2">
        {hours.map((h) => {
          const slotTasks = tasks.filter((t) => {
            if (!t.scheduled_start_at) return false;
            return new Date(t.scheduled_start_at).getHours() === h;
          });
          const isNow = h === currentHour;
          return (
            <div
              key={h}
              className={`flex items-center gap-3 py-2 px-3 rounded-xl border ${
                isNow
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                  : 'border-[var(--border-subtle)]/50'
              }`}
            >
              <span className="w-14 text-xs font-bold tabular-nums text-[var(--text-secondary)]">
                {String(h).padStart(2, '0')}:00
              </span>
              <div className="flex-1 flex flex-wrap gap-2">
                {slotTasks.map((t) => (
                  <span
                    key={t.id}
                    className="px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-semibold"
                  >
                    {t.title}
                  </span>
                ))}
                {slotTasks.length === 0 && unscheduled.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) assignHour(e.target.value, h);
                    }}
                    className="text-xs px-2 py-1 rounded-lg bg-[var(--surface-interactive)] text-[var(--text-muted)] outline-none"
                  >
                    <option value="">+ Schedule task here...</option>
                    {unscheduled.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. HABITS & LIVING GARDEN
// ============================================================================
export const HabitsSection: React.FC = () => {
  const { habits } = useMochiStore();
  const [title, setTitle] = useState('');
  const [htype, setHtype] = useState('boolean');
  const [target, setTarget] = useState(1);

  const addHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await commands.createHabit(title.trim(), htype, target, htype === 'numeric' ? 'units' : '', '#8CE99A', 'slot_left');
    setTitle('');
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={addHabit} className="mochi-widget-surface p-3 flex flex-wrap gap-2 items-center">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New cozy habit (e.g. Sketch 15 mins)..."
          className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
        />
        <select
          value={htype}
          onChange={(e) => setHtype(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
        >
          <option value="boolean">Yes / No</option>
          <option value="numeric">Numeric Goal</option>
        </select>
        {htype === 'numeric' && (
          <input
            type="number"
            min={1}
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            className="w-20 px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none tabular-nums"
          />
        )}
        <button type="submit" className="px-4 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold cursor-pointer">
          Plant Habit
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {habits.map((h) => (
          <div key={h.id} className="mochi-widget-surface p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => commands.logHabitToday(h.id, 1, false)}
                className="cursor-pointer"
              >
                {h.today_completed ? (
                  <CheckCircle2 className="w-6 h-6 text-[var(--status-success)]" />
                ) : (
                  <Circle className="w-6 h-6 text-[var(--text-muted)]" />
                )}
              </button>
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{h.title}</div>
                <div className="text-xs text-[var(--text-secondary)] flex items-center gap-2 tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[var(--accent-warm)]">
                    <Flame className="w-3.5 h-3.5" /> Streak: {h.current_streak}d (Best {h.best_streak}d)
                  </span>
                  {h.habit_type === 'numeric' && (
                    <span>· {h.today_value}/{h.target_value} {h.unit_label}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                title={`Use Streak Freeze (${h.freeze_tokens} left)`}
                onClick={() => commands.logHabitToday(h.id, 0, true)}
                className="px-2 py-1 rounded-lg bg-[var(--surface-interactive)] text-[11px] flex items-center gap-1 cursor-pointer tabular-nums"
              >
                <Snowflake className="w-3 h-3 text-[var(--status-info)]" /> {h.freeze_tokens}
              </button>
              <button
                type="button"
                onClick={() => commands.deleteHabit(h.id)}
                className="p-1.5 rounded-lg hover:bg-[var(--surface-interactive)] text-[var(--status-danger)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 4. STICKY NOTES & MARKDOWN SCRATCHPAD + FTS5 SEARCH
// ============================================================================
export const NotesScratchpadSection: React.FC = () => {
  const { notes } = useMochiStore();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [paper, setPaper] = useState('pastel_yellow');
  const [searchQ, setSearchQ] = useState('');
  const [searchHits, setSearchHits] = useState<SearchResult[]>([]);

  useEffect(() => {
    if (!searchQ.trim()) {
      setSearchHits([]);
      return;
    }
    const id = setTimeout(async () => {
      const r = await commands.globalSearch(searchQ.trim());
      if (r.status === 'ok') setSearchHits(r.data);
    }, 120);
    return () => clearTimeout(id);
  }, [searchQ]);

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !title.trim()) return;
    await commands.upsertNote({
      id: null,
      title: title.trim() || 'Sticky Note',
      content_md: content,
      note_type: 'sticky',
      paper_style: paper,
      is_pinned: true,
      pos_x: 120 + (notes.length % 4) * 40,
      pos_y: 180 + (notes.length % 3) * 40,
      width: null,
      height: null,
      rotation_deg: notes.length % 2 === 0 ? -1.4 : 1.4,
    });
    setTitle('');
    setContent('');
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 mochi-widget-surface px-3.5 py-2">
        <Search className="w-4 h-4 text-[var(--accent-primary)]" />
        <input
          value={searchQ}
          onChange={(e) => setSearchQ(e.target.value)}
          placeholder="Instant FTS5 Search across all tasks & notes..."
          className="flex-1 bg-transparent text-xs outline-none"
        />
      </div>

      {searchHits.length > 0 && (
        <div className="mochi-widget-surface p-3 flex flex-col gap-1.5">
          <div className="text-[11px] font-bold text-[var(--accent-primary)]">FTS5 Matches</div>
          {searchHits.map((h) => (
            <div key={h.entity_id} className="text-xs flex justify-between py-1 border-b border-[var(--border-subtle)]/40">
              <span className="font-semibold">{h.title}</span>
              <span className="text-[var(--text-muted)]">{h.snippet}</span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={addNote} className="mochi-widget-surface p-4 flex flex-col gap-2.5">
        <div className="flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title..."
            className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          />
          <select
            value={paper}
            onChange={(e) => setPaper(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          >
            <option value="pastel_yellow">Pastel Yellow</option>
            <option value="sakura">Sakura Pink</option>
            <option value="mint">Matcha Mint</option>
          </select>
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write Markdown notes or quick ideas to pin onto your desktop wallpaper..."
          className="w-full px-3 py-2 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none resize-none"
        />
        <button type="submit" className="self-end px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
          <StickyNote className="w-3.5 h-3.5" /> Pin to Wallpaper
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {notes.map((n) => (
          <div key={n.id} className="mochi-widget-surface p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold truncate">{n.title || 'Untitled'}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    commands.upsertNote({
                      id: n.id,
                      title: n.title,
                      content_md: n.content_md,
                      note_type: n.note_type,
                      paper_style: n.paper_style,
                      is_pinned: !n.is_pinned_to_wallpaper,
                      pos_x: n.pos_x,
                      pos_y: n.pos_y,
                      width: n.width,
                      height: n.height,
                      rotation_deg: n.rotation_deg,
                    })
                  }
                  className={`p-1 rounded-md cursor-pointer ${
                    n.is_pinned_to_wallpaper ? 'text-[var(--accent-primary)]' : 'opacity-40'
                  }`}
                  title="Pin / Unpin on Wallpaper"
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => commands.deleteNote(n.id)}
                  className="p-1 rounded-md text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap">{n.content_md}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 5. WELLNESS, BREATHING & DAILY MICRO-JOURNAL
// ============================================================================
export const WellnessJournalSection: React.FC = () => {
  const { wellness, checkin, settings, updateSettings, triggerWellnessPreview } = useMochiStore();
  const popupPrefs = usePopupPrefs();
  const [intention, setIntention] = useState(checkin?.morning_intention ?? '');
  const [reflection, setReflection] = useState(checkin?.evening_reflection ?? '');
  const [mood, setMood] = useState(checkin?.mood_code ?? 'calm');
  const [energy, setEnergy] = useState(checkin?.energy_level ?? 4);
  const [showBreathing, setShowBreathing] = useState(false);

  useEffect(() => {
    if (checkin) {
      setIntention(checkin.morning_intention);
      setReflection(checkin.evening_reflection);
      if (checkin.mood_code) setMood(checkin.mood_code);
      if (checkin.energy_level) setEnergy(checkin.energy_level);
    }
  }, [checkin]);

  const moods = [
    { code: 'happy', label: '😊 Happy' },
    { code: 'calm', label: '🍵 Calm' },
    { code: 'focused', label: '⚡ Focused' },
    { code: 'tired', label: '🥱 Tired' },
    { code: 'proud', label: '🌟 Proud' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="mochi-widget-surface p-4 flex flex-col gap-2">
          <div className="text-xs font-bold flex items-center gap-1.5 text-[var(--status-info)]">
            <Droplets className="w-4 h-4" /> Hydration
          </div>
          <div className="text-2xl font-bold tabular-nums">
            {wellness?.water_today_ml ?? 0} <span className="text-xs font-normal">/ {wellness?.water_goal_ml ?? 2000} ml</span>
          </div>
          <button
            type="button"
            onClick={() => commands.logWellness('water', 250)}
            className="px-3 py-1.5 rounded-xl bg-[var(--status-info)] text-white text-xs font-semibold cursor-pointer"
          >
            +250 ml Sip
          </button>
        </div>

        <div className="mochi-widget-surface p-4 flex flex-col gap-2">
          <div className="text-xs font-bold text-[var(--accent-secondary)]">Eye Care &amp; Posture</div>
          <div className="text-xs text-[var(--text-secondary)] tabular-nums">
            20-20-20 breaks today: <strong>{wellness?.eye_care_today ?? 0}</strong> · Stretches: <strong>{wellness?.stretch_today ?? 0}</strong>
          </div>
          <div className="flex gap-2 mt-auto">
            <button type="button" onClick={() => commands.logWellness('eye_care', 20)} className="flex-1 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold cursor-pointer">
              👀 Eye Rest
            </button>
            <button type="button" onClick={() => commands.logWellness('stretch', 30)} className="flex-1 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold cursor-pointer">
              🧘 Stretch
            </button>
          </div>
        </div>

        <div className="mochi-widget-surface p-4 flex flex-col gap-2">
          <div className="text-xs font-bold flex items-center gap-1.5 text-[var(--accent-primary)]">
            <Wind className="w-4 h-4" /> Guided Breathing
          </div>
          <div className="text-xs text-[var(--text-secondary)] tabular-nums">
            Mindful breathing today: {wellness?.breathing_today_sec ?? 0}s
          </div>
          <button
            type="button"
            onClick={() => setShowBreathing(true)}
            className="mt-auto px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
          >
            Start Box Breathing
          </button>
        </div>
      </div>

      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="text-sm font-bold">Pengaturan Pop-up Pengingat Otomatis</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Atur durasi auto-dismiss &amp; uji pop-up Hidrasi, Postur Stretch, serta Mata 20-20-20.
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {[5, 9, 15, 25].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => savePopupPrefs({ autoDismissSec: sec })}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer ${
                  popupPrefs.autoDismissSec === sec
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--surface-interactive)]'
                }`}
              >
                {sec}d
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => triggerWellnessPreview('water')}
            className="px-3 py-1.5 rounded-xl bg-sky-500 text-white text-xs font-bold cursor-pointer hover:brightness-110"
          >
            Tes Pop-up Hidrasi
          </button>
          <button
            type="button"
            onClick={() => triggerWellnessPreview('stretch')}
            className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold cursor-pointer hover:brightness-110"
          >
            Tes Postur &amp; Stretch
          </button>
          <button
            type="button"
            onClick={() => triggerWellnessPreview('eye_care')}
            className="px-3 py-1.5 rounded-xl bg-cyan-500 text-white text-xs font-bold cursor-pointer hover:brightness-110"
          >
            Tes Mata 20-20-20
          </button>
          {settings && (
            <label className="ml-auto flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={popupPrefs.pauseOnHover}
                onChange={(e) => savePopupPrefs({ pauseOnHover: e.target.checked })}
              />
              Jeda saat kursor di atas pop-up
            </label>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-[var(--border-subtle)] text-xs">
          <span className="font-semibold text-[var(--text-secondary)]">Mode Tampilan Pop-up</span>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--surface-interactive)] border border-[var(--border-subtle)]">
            {(
              [
                { id: 'pet_bubble', label: 'Lewat Kucing Saja' },
                { id: 'card', label: 'Kartu Sudut' },
                { id: 'both', label: 'Keduanya' },
              ] as { id: PopupDeliveryMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => savePopupPrefs({ deliveryMode: opt.id })}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  popupPrefs.deliveryMode === opt.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        {settings && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs">
            <label className="flex flex-col gap-1">
              <span className="font-semibold">Interval Hidrasi ({settings.wellness.water_interval_minutes} menit)</span>
              <input
                type="range"
                min={15}
                max={120}
                step={5}
                value={settings.wellness.water_interval_minutes}
                onChange={(e) =>
                  void updateSettings({
                    ...settings,
                    wellness: { ...settings.wellness, water_interval_minutes: Number(e.target.value) },
                  })
                }
                className="accent-sky-500"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-semibold">Interval Postur Stretch ({settings.wellness.stretch_interval_minutes} menit)</span>
              <input
                type="range"
                min={20}
                max={120}
                step={5}
                value={settings.wellness.stretch_interval_minutes}
                onChange={(e) =>
                  void updateSettings({
                    ...settings,
                    wellness: { ...settings.wellness, stretch_interval_minutes: Number(e.target.value) },
                  })
                }
                className="accent-emerald-500"
              />
            </label>
          </div>
        )}
      </div>

      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="text-sm font-bold flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[var(--accent-warm)]" /> Daily Micro-Journal &amp; Mood Check-In
        </div>
        <div>
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Morning Intention — What is the #1 thing you want to finish today?
          </label>
          <input
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {moods.map((m) => (
            <button
              key={m.code}
              type="button"
              onClick={() => setMood(m.code)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                mood === m.code
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-[var(--surface-interactive)]'
              }`}
            >
              {m.label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-2 text-xs">
            <span>Energy:</span>
            <input type="range" min={1} max={5} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} />
            <span className="tabular-nums font-bold">{energy}/5</span>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-[var(--text-secondary)]">Evening Wind-Down Reflection</label>
          <textarea
            rows={2}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none resize-none"
          />
        </div>

        <button
          type="button"
          onClick={() => commands.saveDailyCheckin(intention, reflection, mood, energy, '[]')}
          className="self-end px-4 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold cursor-pointer"
        >
          Save Today&apos;s Check-in
        </button>
      </div>

      {showBreathing && <GuidedBreathingModal onClose={() => setShowBreathing(false)} />}
    </div>
  );
};

// ============================================================================
// 6. NATIVE RUST AUDIO AMBIENCE STUDIO (17 PROCEDURAL TRACKS + LOCAL MUSIC)
// ============================================================================
const TRACK_LABELS: Record<string, string> = {
  rain_glass: 'Rain on Glass',
  rain_roof: 'Rain on Tin Roof',
  thunder: 'Distant Thunder',
  forest_wind: 'Pine Forest Wind',
  ocean_waves: 'Ocean Waves',
  flowing_river: 'Flowing River',
  night_crickets: 'Night Crickets',
  fireplace: 'Wooden Fireplace',
  cafe_murmur: 'Cozy Cafe Murmur',
  mech_keyboard: 'Thocky Keyboard',
  cat_purr: 'Cat Purring ASMR',
  white_noise: 'White Noise',
  pink_noise: 'Pink Noise',
  brown_noise: 'Brown Noise',
  binaural_alpha: 'Binaural Alpha (10 Hz)',
  binaural_beta: 'Binaural Beta (16 Hz)',
  binaural_gamma: 'Binaural Gamma (40 Hz)',
};

export const AudioStudioSection: React.FC = () => {
  const { audio, soundPresets } = useMochiStore();
  const [presetName, setPresetName] = useState('');

  const updateTrack = (cfg: SoundTrackConfig) => {
    commands.setAudioTrack(cfg);
  };

  const pickMusicFolder = async () => {
    const dir = await openDialog({ directory: true, multiple: false });
    if (typeof dir === 'string') {
      await commands.scanLocalMusic(dir);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="mochi-widget-surface p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[240px]">
          <Volume2 className="w-5 h-5 text-[var(--accent-primary)]" />
          <span className="text-xs font-bold">Master Volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={audio?.master_volume ?? 0.7}
            onChange={(e) => commands.setAudioMasterVolume(parseFloat(e.target.value))}
            className="flex-1 accent-[var(--accent-primary)]"
          />
          <span className="text-xs tabular-nums font-bold w-10">
            {Math.round((audio?.master_volume ?? 0.7) * 100)}%
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {soundPresets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => commands.applySoundPreset(p.master_volume, p.tracks)}
              className="px-3 py-1 rounded-full bg-[var(--surface-interactive)] hover:bg-[var(--accent-primary)] hover:text-white text-xs font-semibold cursor-pointer"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {(audio?.tracks ?? []).map((t) => (
          <div key={t.track_id} className="mochi-widget-surface p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{TRACK_LABELS[t.track_id] || t.track_id}</span>
              <span className="tabular-nums text-[var(--accent-primary)]">{Math.round(t.vol * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={t.vol}
              onChange={(e) => updateTrack({ ...t, vol: parseFloat(e.target.value) })}
              className="w-full accent-[var(--accent-secondary)]"
            />
            <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={t.lowpass}
                  onChange={(e) => updateTrack({ ...t, lowpass: e.target.checked })}
                />
                Indoor Muffler (LPF)
              </label>
              <label className="flex items-center gap-1">
                Pan
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.1}
                  value={t.pan}
                  onChange={(e) => updateTrack({ ...t, pan: parseFloat(e.target.value) })}
                  className="w-16"
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {/* Save Preset & Local Music Player */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="mochi-widget-surface p-4 flex gap-2 items-center">
          <input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Save current mix as preset..."
            className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs outline-none"
          />
          <button
            type="button"
            onClick={async () => {
              if (!presetName.trim() || !audio) return;
              await commands.saveSoundPreset(
                presetName.trim(),
                audio.master_volume,
                audio.tracks.filter((x) => x.vol > 0.01),
              );
              setPresetName('');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold cursor-pointer"
          >
            Save Mix
          </button>
        </div>

        <div className="mochi-widget-surface p-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Music className="w-4 h-4 text-[var(--accent-secondary)] shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">
                {audio?.local_current_track || 'Local Music Folder (MP3/FLAC/OGG/WAV)'}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                {audio?.local_playlist.length ?? 0} tracks loaded
              </div>
            </div>
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button type="button" onClick={pickMusicFolder} className="px-2.5 py-1.5 rounded-xl bg-[var(--surface-interactive)] text-xs font-semibold flex items-center gap-1 cursor-pointer">
              <FolderOpen className="w-3.5 h-3.5" /> Folder
            </button>
            {(audio?.local_playlist.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={() =>
                  audio?.local_current_track
                    ? commands.toggleLocalMusic()
                    : commands.playLocalMusicIndex(0)
                }
                className="px-3 py-1.5 rounded-xl bg-[var(--accent-secondary)] text-white text-xs font-semibold cursor-pointer"
              >
                {audio?.local_playing ? 'Pause' : 'Play'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. DEEP WORK ANALYTICS & CONTRIBUTION HEATMAP
// ============================================================================
export const AnalyticsSection: React.FC = () => {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [activity, setActivity] = useState<AppActivityHourly[]>([]);

  useEffect(() => {
    commands.getAnalyticsSummary().then((r) => {
      if (r.status === 'ok') setSummary(r.data);
    });
    commands.getRecentActivity().then((r) => {
      if (r.status === 'ok') setActivity(r.data);
    });
  }, []);

  if (!summary) {
    return <div className="text-xs text-[var(--text-muted)]">Loading local analytics...</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Focus (7 Days)', val: `${summary.total_focus_minutes_7d}m` },
          { label: 'Focus (30 Days)', val: `${summary.total_focus_minutes_30d}m` },
          { label: 'Sessions Completed', val: `${summary.total_sessions_completed}` },
          { label: 'Focus Streak', val: `${summary.current_focus_streak_days} days` },
        ].map((kpi) => (
          <div key={kpi.label} className="mochi-widget-surface p-4">
            <div className="text-xs text-[var(--text-secondary)]">{kpi.label}</div>
            <div className="text-2xl font-bold tabular-nums mt-1">{kpi.val}</div>
          </div>
        ))}
      </div>

      {/* GitHub-Style Contribution Heatmap */}
      <div className="mochi-widget-surface p-4 flex flex-col gap-3">
        <div className="text-xs font-bold flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-[var(--accent-primary)]" /> 20-Week Focus Contribution Heatmap
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1">
          {summary.heatmap.map((d) => {
            const bg =
              d.level === 0
                ? 'var(--surface-interactive)'
                : d.level === 1
                ? 'rgba(255, 123, 156, 0.35)'
                : d.level === 2
                ? 'rgba(255, 123, 156, 0.58)'
                : d.level === 3
                ? 'rgba(255, 123, 156, 0.80)'
                : 'var(--accent-primary)';
            return (
              <div
                key={d.date}
                title={`${d.date}: ${d.focus_minutes}m focus, ${d.tasks_completed} tasks`}
                className="w-3.5 h-3.5 rounded-[3px]"
                style={{ background: bg }}
              />
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="mochi-widget-surface p-4 flex flex-col gap-2">
          <div className="text-xs font-bold">Time by Project</div>
          {summary.by_project.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)]">Complete a focus session to see project distribution.</div>
          ) : (
            summary.by_project.map((p) => (
              <div key={p.project_name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color_hex }} />
                  {p.project_name}
                </span>
                <span className="tabular-nums font-semibold">{p.minutes} mins</span>
              </div>
            ))
          )}
        </div>

        <div className="mochi-widget-surface p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Local Activity Insights (Opt-In)</span>
            <button
              type="button"
              onClick={async () => {
                await commands.purgeActivityHistory();
                setActivity([]);
              }}
              className="text-[11px] text-[var(--status-danger)] hover:underline cursor-pointer"
            >
              Purge Activity Data
            </button>
          </div>
          {activity.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)]">No activity recorded (enable Opt-in Activity Tracker in Settings if desired).</div>
          ) : (
            activity.slice(0, 6).map((a) => (
              <div key={a.id} className="flex justify-between text-xs">
                <span>{a.app_name}</span>
                <span className="tabular-nums text-[var(--text-secondary)]">
                  {Math.round(a.active_seconds / 60)}m ({a.category})
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
