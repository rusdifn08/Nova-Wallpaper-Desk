import React, { useEffect, useState } from 'react';
import { Command, Search, Sparkles, X } from 'lucide-react';
import { commands, type SearchResult } from '../../bindings';

export const CommandPaletteWindow: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-ui-theme', 'midnight-matcha');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        commands.hideCommandPalette();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.startsWith('>') || trimmed.startsWith('=')) {
      setResults([]);
      return;
    }
    const id = setTimeout(async () => {
      const res = await commands.globalSearch(trimmed);
      if (res.status === 'ok') {
        setResults(res.data);
      }
    }, 100);
    return () => clearTimeout(id);
  }, [query]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const res = await commands.executeCommandPalette(query.trim());
    if (res.status === 'ok') {
      setFeedback(res.data);
      if (!query.trim().startsWith('=')) {
        setTimeout(() => {
          setQuery('');
          setFeedback(null);
          commands.hideCommandPalette();
        }, 700);
      }
    }
  };

  const quickShortcuts = [
    { label: '> pomo 25', desc: 'Start 25m Pomodoro' },
    { label: '> task Finish spec !high tomorrow ~2p', desc: 'NLP Quick-Capture Task' },
    { label: '> note Quick idea on desktop', desc: 'Pin Sticky Note' },
    { label: '> theme onsen', desc: 'Switch Wallpaper Theme' },
    { label: '> overlay', desc: 'Toggle Floating Pet Overlay' },
    { label: '= (25 * 4) + 15', desc: 'Offline Calculator' },
  ];

  return (
    <div className="w-full h-full p-3 flex flex-col">
      <div className="mochi-widget-surface flex-1 flex flex-col overflow-hidden rounded-[24px] border border-[var(--border-subtle)] shadow-2xl">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]"
        >
          <Search className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFeedback(null);
            }}
            placeholder="Search tasks/notes, type '> pomo 25', '> task ...', or '= 12*8'..."
            className="flex-1 bg-transparent text-sm outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <button
            type="button"
            onClick={() => commands.hideCommandPalette()}
            className="p-1 rounded-lg hover:bg-[var(--surface-interactive)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        {feedback && (
          <div className="px-4 py-2 bg-[var(--accent-primary)]/20 text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" /> {feedback}
          </div>
        )}

        <div className="flex-1 overflow-y-auto mochi-scroll p-3 flex flex-col gap-1.5">
          {results.length > 0 ? (
            results.map((r) => (
              <button
                key={`${r.entity_type}-${r.entity_id}`}
                type="button"
                onClick={() => {
                  commands.openDashboardWindow();
                  commands.hideCommandPalette();
                }}
                className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--surface-interactive)] text-left cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold">{r.title || 'Untitled'}</div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate max-w-[480px]">{r.snippet}</div>
                </div>
                <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-[var(--surface-interactive)]">
                  {r.entity_type}
                </span>
              </button>
            ))
          ) : (
            <>
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] px-2 py-1 flex items-center gap-1.5">
                <Command className="w-3 h-3" /> Quick Commands
              </div>
              {quickShortcuts.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setQuery(s.label)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[var(--surface-interactive)] text-left cursor-pointer"
                >
                  <code className="text-xs font-mono text-[var(--accent-primary)]">{s.label}</code>
                  <span className="text-xs text-[var(--text-secondary)]">{s.desc}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
