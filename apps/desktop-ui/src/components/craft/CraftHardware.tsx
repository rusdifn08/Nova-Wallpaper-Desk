import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

export const RedBinderClipSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="34"
    height="26"
    viewBox="0 0 34 26"
    fill="none"
    className={`pointer-events-none drop-shadow-sm ${className}`}
  >
    <path
      d="M11 10 C11 2, 23 2, 23 10"
      stroke="#A1A1AA"
      strokeWidth="2"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M13 10 C13 4, 21 4, 21 10"
      stroke="#D4D4D8"
      strokeWidth="1.5"
      strokeLinecap="round"
      fill="none"
    />
    <rect x="4" y="10" width="26" height="13" rx="2.5" fill="var(--clip-metal-color, #D9383A)" />
    <rect x="6" y="12" width="22" height="2" rx="1" fill="rgba(255,255,255,0.28)" />
  </svg>
);

export const WoodenClothespinSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="14"
    height="26"
    viewBox="0 0 14 26"
    fill="none"
    className={`pointer-events-none drop-shadow-xs ${className}`}
  >
    <rect x="3" y="1" width="8" height="23" rx="2" fill="#D4A373" stroke="#8C6239" strokeWidth="1" />
    <line x1="3" y1="11" x2="11" y2="11" stroke="#6B7280" strokeWidth="2" />
    <circle cx="7" cy="21" r="1.1" fill="#8C6239" />
  </svg>
);

export const StarPushPinSvg: React.FC<{ color?: string; className?: string }> = ({
  color = '#FF5C77',
  className = '',
}) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill={color}
    className={`pointer-events-none drop-shadow-sm ${className}`}
  >
    <path
      d="M12 2.5 L14.8 8.3 L21.2 9.2 L16.6 13.7 L17.7 20.1 L12 17.1 L6.3 20.1 L7.4 13.7 L2.8 9.2 L9.2 8.3 Z"
      stroke="#2B1E1A"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

export const TranslucentTapeHandle: React.FC<{
  onMouseDown?: (e: React.MouseEvent) => void;
  onPointerDown?: (e: React.PointerEvent) => void;
  title?: string;
  className?: string;
}> = ({
  onMouseDown,
  onPointerDown,
  title = 'halo! geser aku dari selotipnya',
  className = '',
}) => (
  <div
    onMouseDown={onMouseDown}
    onPointerDown={onPointerDown}
    title={title}
    className={`nova-tape-handle w-24 h-4 mx-auto rounded-xs cursor-grab active:cursor-grabbing flex items-center justify-center ${className}`}
  >
    <span className="w-10 h-0.5 rounded-full bg-[#2B1E1A]/15" />
  </div>
);

export const WaxSealBadge: React.FC<{ label?: string; className?: string }> = ({
  label = '★',
  className = '',
}) => (
  <div
    className={`pointer-events-none select-none w-10 h-10 rounded-full flex items-center justify-center text-xs font-extrabold text-[#FFF7E6] shadow-md border-2 border-[#9B1C1C] ${className}`}
    style={{
      background: 'radial-gradient(circle at 35% 35%, #EF4444 0%, #B91C1C 72%, #7F1D1D 100%)',
    }}
  >
    {label}
  </div>
);

export const PostageStampSticker: React.FC<{
  label?: string;
  sublabel?: string;
  className?: string;
}> = ({ label = 'NATAL', sublabel = 'DEC 25', className = '' }) => (
  <div
    className={`pointer-events-none select-none px-2.5 py-1.5 bg-[#FFFDF8] text-[#B91C1C] border-2 border-dashed border-[#B91C1C]/70 rounded-xs shadow-sm text-center ${className}`}
  >
    <div className="text-[10px] font-black tracking-widest leading-none">{label}</div>
    <div className="text-[8px] font-bold tracking-wider opacity-75 mt-0.5">{sublabel}</div>
  </div>
);

export const GreetingBubblePill: React.FC = () => {
  const { profile, settings } = useMochiStore();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const greetingText = useMemo(() => {
    const h = now.getHours();
    const isEn = settings?.accessibility.language === 'en';
    const name = profile?.display_name || 'Teman';
    if (h >= 5 && h < 11) return isEn ? `good morning, ${name} ☀️` : `selamat pagi, ${name} ☀️`;
    if (h >= 11 && h < 15) return isEn ? `good afternoon, ${name} 🌤️` : `selamat siang, ${name} 🌤️`;
    if (h >= 15 && h < 19) return isEn ? `good evening, ${name} 🌇` : `selamat sore, ${name} 🌇`;
    return isEn ? `cozy night, ${name} 🌙` : `selamat malam, ${name} 🌙`;
  }, [now, profile?.display_name, settings?.accessibility.language]);

  if (!settings?.visibility.wallpaper.greeting_pill) return null;
  if (profile && profile.show_greeting_pill === false) return null;

  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <div
      data-hitbox-id="wallpaper_greeting_pill"
      className="px-3.5 py-1.5 rounded-full mochi-widget-surface backdrop-blur-xl border border-[var(--border-subtle)] text-xs font-bold flex items-center gap-2 shadow-lg"
    >
      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 shadow-xs" />
      <span>{greetingText}</span>
      <span className="h-3 w-px bg-[var(--border-subtle)]" />
      <span className="tabular-nums font-extrabold text-[var(--accent-primary)]">{hhmm}</span>
    </div>
  );
};

export const SeasonalNudgeBadge: React.FC<{
  onSelectTheme?: (themeId: string) => void;
}> = ({ onSelectTheme }) => {
  const { dismissedSeasons, refreshBootstrap } = useMochiStore();
  const month = new Date().getMonth() + 1; // 1..12
  const year = new Date().getFullYear();

  const seasonal = useMemo(() => {
    if (month === 12) {
      return {
        key: `christmas_${year}`,
        themeId: 'natal_gabus',
        label: 'Suasana Natal tersedia di Ganti Tema ✨',
      };
    }
    if (month === 1) {
      return {
        key: `new_year_${year}`,
        themeId: 'tahun_baru',
        label: 'Tema Tahun Baru siap dicoba ✨',
      };
    }
    return null;
  }, [month, year]);

  if (!seasonal || dismissedSeasons.includes(seasonal.key)) {
    return null;
  }

  return (
    <div
      data-hitbox-id="seasonal_nudge_pill"
      className="px-2.5 py-1 rounded-full mochi-widget-surface text-[11px] font-semibold flex items-center gap-1.5 border border-[var(--accent-primary)]/40"
    >
      <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
      <button
        type="button"
        onClick={() => onSelectTheme?.(seasonal.themeId)}
        className="hover:underline cursor-pointer"
      >
        {seasonal.label}
      </button>
      <button
        type="button"
        onClick={async () => {
          await commands.dismissSeasonalNudge(seasonal.key);
          await refreshBootstrap();
        }}
        className="opacity-60 hover:opacity-100 cursor-pointer"
        title="Sembunyikan info musiman"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
};
