import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CalendarDays,
  Check,
  CheckCircle2,
  Droplets,
  Eye,
  Info,
  Moon,
  Pause,
  Play,
  ShieldAlert,
  Timer,
  X,
} from 'lucide-react';
import { commands } from '../../bindings';
import { useMochiStore } from '../../store/useMochiStore';

export type PopupDeliveryMode = 'pet_bubble' | 'card' | 'both';

export interface PopupPrefs {
  autoDismissSec: number;
  pauseOnHover: boolean;
  deliveryMode: PopupDeliveryMode;
}

export const POPUP_PREFS_STORAGE_KEY = 'novadesk_popup_prefs_v1';
const POPUP_PREFS_EVENT = 'novadesk-popup-prefs';

export const DEFAULT_POPUP_PREFS: PopupPrefs = {
  autoDismissSec: 9,
  pauseOnHover: true,
  deliveryMode: 'pet_bubble',
};

export function loadPopupPrefs(): PopupPrefs {
  try {
    const raw = localStorage.getItem(POPUP_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_POPUP_PREFS;
    const parsed = JSON.parse(raw) as Partial<PopupPrefs>;
    const sec =
      typeof parsed.autoDismissSec === 'number' && Number.isFinite(parsed.autoDismissSec)
        ? Math.max(4, Math.min(45, Math.round(parsed.autoDismissSec)))
        : DEFAULT_POPUP_PREFS.autoDismissSec;
    const mode: PopupDeliveryMode =
      parsed.deliveryMode === 'card' || parsed.deliveryMode === 'both' || parsed.deliveryMode === 'pet_bubble'
        ? parsed.deliveryMode
        : DEFAULT_POPUP_PREFS.deliveryMode;
    return {
      autoDismissSec: sec,
      pauseOnHover:
        typeof parsed.pauseOnHover === 'boolean'
          ? parsed.pauseOnHover
          : DEFAULT_POPUP_PREFS.pauseOnHover,
      deliveryMode: mode,
    };
  } catch {
    return DEFAULT_POPUP_PREFS;
  }
}

export function savePopupPrefs(patch: Partial<PopupPrefs>): PopupPrefs {
  const next: PopupPrefs = { ...loadPopupPrefs(), ...patch };
  try {
    localStorage.setItem(POPUP_PREFS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(POPUP_PREFS_EVENT, { detail: next }));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function usePopupPrefs(): PopupPrefs {
  const [prefs, setPrefs] = useState<PopupPrefs>(loadPopupPrefs);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const ce = e as CustomEvent<PopupPrefs>;
      setPrefs(ce.detail ?? loadPopupPrefs());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === POPUP_PREFS_STORAGE_KEY) {
        setPrefs(loadPopupPrefs());
      }
    };
    window.addEventListener(POPUP_PREFS_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(POPUP_PREFS_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return prefs;
}

export type ToastVariant =
  | 'water'
  | 'stretch'
  | 'eye_care'
  | 'bedtime'
  | 'calendar'
  | 'distraction'
  | 'success'
  | 'info';

export interface ToastAction {
  label: string;
  primary?: boolean;
  onClick: () => void | Promise<void>;
}

export interface AutoDismissToastCardProps {
  variant: ToastVariant;
  title: string;
  message: string;
  durationSec?: number;
  pauseOnHover?: boolean;
  guidedTimerSec?: number;
  guidedLabel?: string;
  onCompleteGuided?: () => void | Promise<void>;
  actions?: ToastAction[];
  onDismiss: () => void;
  className?: string;
  hitboxId?: string;
}

const VARIANT_META: Record<
  ToastVariant,
  {
    accentHex: string;
    softBg: string;
    ringBorder: string;
    badgeLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  water: {
    accentHex: '#0EA5E9',
    softBg: 'rgba(14, 165, 233, 0.14)',
    ringBorder: 'rgba(14, 165, 233, 0.48)',
    badgeLabel: 'Hidrasi',
    Icon: Droplets,
  },
  stretch: {
    accentHex: '#10B981',
    softBg: 'rgba(16, 185, 129, 0.14)',
    ringBorder: 'rgba(16, 185, 129, 0.48)',
    badgeLabel: 'Postur & Stretch',
    Icon: Activity,
  },
  eye_care: {
    accentHex: '#06B6D4',
    softBg: 'rgba(6, 182, 212, 0.14)',
    ringBorder: 'rgba(6, 182, 212, 0.48)',
    badgeLabel: 'Mata 20-20-20',
    Icon: Eye,
  },
  bedtime: {
    accentHex: '#6366F1',
    softBg: 'rgba(99, 102, 241, 0.15)',
    ringBorder: 'rgba(99, 102, 241, 0.48)',
    badgeLabel: 'Istirahat',
    Icon: Moon,
  },
  calendar: {
    accentHex: '#EC4899',
    softBg: 'rgba(236, 72, 153, 0.14)',
    ringBorder: 'rgba(236, 72, 153, 0.48)',
    badgeLabel: 'Agenda',
    Icon: CalendarDays,
  },
  distraction: {
    accentHex: '#F59E0B',
    softBg: 'rgba(245, 158, 11, 0.15)',
    ringBorder: 'rgba(245, 158, 11, 0.5)',
    badgeLabel: 'Perisai Fokus',
    Icon: ShieldAlert,
  },
  success: {
    accentHex: '#10B981',
    softBg: 'rgba(16, 185, 129, 0.15)',
    ringBorder: 'rgba(16, 185, 129, 0.48)',
    badgeLabel: 'Berhasil',
    Icon: CheckCircle2,
  },
  info: {
    accentHex: '#6366F1',
    softBg: 'rgba(99, 102, 241, 0.14)',
    ringBorder: 'rgba(99, 102, 241, 0.44)',
    badgeLabel: 'Info',
    Icon: Info,
  },
};

export const AutoDismissToastCard: React.FC<AutoDismissToastCardProps> = ({
  variant,
  title,
  message,
  durationSec = 9,
  pauseOnHover = true,
  guidedTimerSec,
  guidedLabel,
  onCompleteGuided,
  actions = [],
  onDismiss,
  className = '',
  hitboxId,
}) => {
  const meta = VARIANT_META[variant];
  const Icon = meta.Icon;
  const totalMs = Math.max(2000, durationSec * 1000);
  const [remainingMs, setRemainingMs] = useState(totalMs);
  const [hovered, setHovered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [guidedRunning, setGuidedRunning] = useState(false);
  const [guidedLeft, setGuidedLeft] = useState(guidedTimerSec ?? 20);
  const dismissedRef = useRef(false);
  const onDismissRef = useRef(onDismiss);
  const onCompleteGuidedRef = useRef(onCompleteGuided);

  onDismissRef.current = onDismiss;
  onCompleteGuidedRef.current = onCompleteGuided;

  const triggerDismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setClosing(true);
    setTimeout(() => {
      onDismissRef.current();
    }, 180);
  };

  // Reset countdown when toast content changes
  useEffect(() => {
    dismissedRef.current = false;
    setClosing(false);
    setRemainingMs(totalMs);
    setGuidedRunning(false);
    setGuidedLeft(guidedTimerSec ?? 20);
  }, [variant, title, message, totalMs, guidedTimerSec]);

  // Auto-dismiss progress countdown (pauses cleanly on hover or while guided stretch/eye timer runs)
  useEffect(() => {
    if (closing || guidedRunning) return;
    if (pauseOnHover && hovered) return;
    const stepMs = 50;
    const timer = window.setInterval(() => {
      setRemainingMs((prev) => {
        const next = prev - stepMs;
        if (next <= 0) {
          window.clearInterval(timer);
          if (!dismissedRef.current) {
            dismissedRef.current = true;
            setClosing(true);
            setTimeout(() => onDismissRef.current(), 180);
          }
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [hovered, pauseOnHover, closing, guidedRunning]);

  // Inline guided timer for Posture Stretch / Eye Care 20-20-20
  useEffect(() => {
    if (!guidedRunning || !guidedTimerSec) return;
    const timer = window.setInterval(() => {
      setGuidedLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setGuidedRunning(false);
          void Promise.resolve(onCompleteGuidedRef.current?.()).finally(() => {
            if (!dismissedRef.current) {
              dismissedRef.current = true;
              setClosing(true);
              setTimeout(() => onDismissRef.current(), 180);
            }
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [guidedRunning, guidedTimerSec]);

  const progressPct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const secsLeft = Math.ceil(remainingMs / 1000);
  const guidedTotal = Math.max(1, guidedTimerSec ?? 20);
  const ringRadius = 11;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - guidedLeft / guidedTotal);

  return (
    <div
      data-overlay-hitbox={hitboxId}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`pointer-events-auto relative w-[312px] max-w-[92vw] overflow-hidden rounded-2xl mochi-widget-surface backdrop-blur-2xl shadow-2xl transition-all duration-200 ${
        closing ? 'opacity-0 translate-y-2 scale-95' : 'opacity-100 translate-y-0 scale-100'
      } ${className}`}
      style={{
        border: `1.5px solid ${meta.ringBorder}`,
        boxShadow: `0 18px 36px -12px rgba(0,0,0,0.34), 0 0 0 1px ${meta.softBg}`,
      }}
    >
      <div className="p-3.5 pb-3 flex flex-col gap-2.5">
        {/* Header Row */}
        <div className="flex items-start gap-2.5">
          <div
            className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center border"
            style={{
              backgroundColor: meta.softBg,
              borderColor: meta.ringBorder,
              color: meta.accentHex,
            }}
          >
            <Icon className="w-4.5 h-4.5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-[9.5px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full"
                style={{ backgroundColor: meta.softBg, color: meta.accentHex }}
              >
                {meta.badgeLabel}
              </span>
              {guidedRunning ? (
                <span className="text-[10px] font-bold text-[var(--accent-secondary)] tabular-nums inline-flex items-center gap-0.5">
                  <Timer className="w-3 h-3" /> {guidedLeft}d
                </span>
              ) : pauseOnHover && hovered ? (
                <span className="text-[9.5px] font-bold text-[var(--text-muted)] inline-flex items-center gap-0.5">
                  <Pause className="w-2.5 h-2.5" /> Dijeda
                </span>
              ) : (
                <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                  Tutup {secsLeft}d
                </span>
              )}
            </div>
            <div className="text-xs font-extrabold text-[var(--text-primary)] leading-snug mt-0.5">
              {title}
            </div>
          </div>

          <button
            type="button"
            onClick={triggerDismiss}
            title="Tutup sekarang"
            className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-interactive)] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Message Body */}
        <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
          {guidedRunning
            ? `Ikuti ritme tenang — selesai otomatis dalam ${guidedLeft} detik.`
            : message}
        </p>

        {/* Inline Guided Stretch / Eye-Rest Progress Ring */}
        {guidedTimerSec && guidedRunning && (
          <div
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border"
            style={{ backgroundColor: meta.softBg, borderColor: meta.ringBorder }}
          >
            <svg width="28" height="28" viewBox="0 0 28 28" className="-rotate-90 shrink-0">
              <circle
                cx="14"
                cy="14"
                r={ringRadius}
                stroke="rgba(148,163,184,0.3)"
                strokeWidth="3"
                fill="none"
              />
              <circle
                cx="14"
                cy="14"
                r={ringRadius}
                stroke={meta.accentHex}
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                style={{ transition: 'stroke-dashoffset 0.9s linear' }}
              />
            </svg>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-extrabold text-[var(--text-primary)] tabular-nums">
                {guidedLabel ?? 'Timer Panduan'} · {guidedLeft}d tersisa
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                Otomatis tercatat &amp; tertutup saat selesai
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGuidedRunning(false)}
              className="px-2 py-1 rounded-lg bg-[var(--surface-widget)] text-[10px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}

        {/* Action Buttons Row */}
        {(guidedTimerSec || actions.length > 0) && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            {guidedTimerSec && !guidedRunning && (
              <button
                type="button"
                onClick={() => {
                  setGuidedLeft(guidedTimerSec);
                  setGuidedRunning(true);
                }}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer hover:brightness-110 active:scale-95 transition-all shadow-xs"
                style={{ backgroundColor: meta.accentHex }}
              >
                <Play className="w-3 h-3 fill-current" /> Mulai {guidedTimerSec}d
              </button>
            )}
            {actions.map((act) => (
              <button
                key={act.label}
                type="button"
                onClick={() => {
                  void Promise.resolve(act.onClick()).finally(() => {
                    triggerDismiss();
                  });
                }}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95 ${
                  act.primary && !guidedTimerSec
                    ? 'text-white shadow-xs hover:brightness-110'
                    : 'bg-[var(--surface-interactive)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:brightness-95'
                }`}
                style={
                  act.primary && !guidedTimerSec ? { backgroundColor: meta.accentHex } : undefined
                }
              >
                {act.primary && !guidedTimerSec && <Check className="w-3 h-3" />}
                <span>{act.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Smooth Bottom Auto-Dismiss Progress Bar */}
      <div className="h-[3px] w-full bg-[var(--surface-interactive)]/80 overflow-hidden">
        <div
          className="h-full transition-[width] duration-75 linear"
          style={{
            width: `${guidedRunning ? (guidedLeft / guidedTotal) * 100 : progressPct}%`,
            backgroundColor: meta.accentHex,
          }}
        />
      </div>
    </div>
  );
};

/**
 * Unified non-overlapping vertical stack for Wellness (Hydration, Posture Stretch,
 * 20-20-20 Eye Care, Bedtime), Calendar Reminders, and Distraction Shield nudges.
 * Returns `null` when empty so SmartHover overlay keeps zero ghost hitboxes.
 */
export const WellnessAndReminderStack: React.FC<{
  className?: string;
  withOverlayHitbox?: boolean;
}> = ({ className = 'fixed bottom-16 right-5 z-40', withOverlayHitbox = false }) => {
  const activeWellnessReminder = useMochiStore((s) => s.activeWellnessReminder);
  const activeCalendarReminder = useMochiStore((s) => s.activeCalendarReminder);
  const activeDistraction = useMochiStore((s) => s.activeDistraction);
  const clearWellnessReminder = useMochiStore((s) => s.clearWellnessReminder);
  const clearCalendarReminder = useMochiStore((s) => s.clearCalendarReminder);
  const clearDistraction = useMochiStore((s) => s.clearDistraction);
  const refreshBootstrap = useMochiStore((s) => s.refreshBootstrap);
  const roamingPetEnabled = useMochiStore((s) => Boolean(s.roamingPet?.is_enabled));
  const popupPrefs = usePopupPrefs();

  // Only render corner cards when deliveryMode allows cards (or pet is hidden so reminders never vanish silently)
  const showCornerCards =
    popupPrefs.deliveryMode === 'card' || popupPrefs.deliveryMode === 'both' || !roamingPetEnabled;

  const hasAny =
    showCornerCards &&
    Boolean(activeWellnessReminder || activeCalendarReminder || activeDistraction);

  const wellnessCardProps = useMemo(() => {
    if (!activeWellnessReminder) return null;
    const rt = activeWellnessReminder.reminder_type;
    if (rt === 'water') {
      return {
        variant: 'water' as ToastVariant,
        actions: [
          {
            label: '+250ml Air',
            primary: true,
            onClick: async () => {
              await commands.logWellness('water', 250);
              await commands.playUiSfx('water_drop');
              await refreshBootstrap();
            },
          },
          {
            label: '+500ml',
            onClick: async () => {
              await commands.logWellness('water', 500);
              await commands.playUiSfx('water_drop');
              await refreshBootstrap();
            },
          },
        ],
      };
    }
    if (rt === 'stretch') {
      return {
        variant: 'stretch' as ToastVariant,
        guidedTimerSec: 20,
        guidedLabel: 'Peregangan Bahu',
        onCompleteGuided: async () => {
          await commands.logWellness('stretch', 30);
          await refreshBootstrap();
        },
        actions: [
          {
            label: 'Sudah Stretch',
            onClick: async () => {
              await commands.logWellness('stretch', 30);
              await refreshBootstrap();
            },
          },
        ],
      };
    }
    if (rt === 'eye_care') {
      return {
        variant: 'eye_care' as ToastVariant,
        guidedTimerSec: 20,
        guidedLabel: 'Istirahat Mata',
        onCompleteGuided: async () => {
          await commands.logWellness('eye_care', 20);
          await refreshBootstrap();
        },
        actions: [
          {
            label: 'Mata Segar',
            onClick: async () => {
              await commands.logWellness('eye_care', 20);
              await refreshBootstrap();
            },
          },
        ],
      };
    }
    return {
      variant: 'bedtime' as ToastVariant,
      actions: [
        {
          label: 'Siap Istirahat',
          primary: true,
          onClick: () => clearWellnessReminder(),
        },
      ],
    };
  }, [activeWellnessReminder, refreshBootstrap, clearWellnessReminder]);

  if (!hasAny) return null;

  return (
    <div
      data-overlay-hitbox={withOverlayHitbox ? 'wellness_reminder_stack' : undefined}
      className={`pointer-events-none flex flex-col-reverse items-end gap-2.5 ${className}`}
    >
      {activeWellnessReminder && wellnessCardProps && (
        <AutoDismissToastCard
          variant={wellnessCardProps.variant}
          title={activeWellnessReminder.title}
          message={activeWellnessReminder.message}
          durationSec={popupPrefs.autoDismissSec}
          pauseOnHover={popupPrefs.pauseOnHover}
          guidedTimerSec={wellnessCardProps.guidedTimerSec}
          guidedLabel={wellnessCardProps.guidedLabel}
          onCompleteGuided={wellnessCardProps.onCompleteGuided}
          actions={wellnessCardProps.actions}
          onDismiss={clearWellnessReminder}
        />
      )}

      {activeCalendarReminder && (
        <AutoDismissToastCard
          variant="calendar"
          title={activeCalendarReminder.title}
          message={
            activeCalendarReminder.minutes_until <= 1
              ? 'Agenda dimulai sekarang! Siapkan ruang kerja Anda.'
              : `Agenda dimulai dalam ${activeCalendarReminder.minutes_until} menit.`
          }
          durationSec={popupPrefs.autoDismissSec + 2}
          pauseOnHover={popupPrefs.pauseOnHover}
          actions={[
            {
              label: 'Mengerti',
              primary: true,
              onClick: () => clearCalendarReminder(),
            },
          ]}
          onDismiss={clearCalendarReminder}
        />
      )}

      {activeDistraction && (
        <AutoDismissToastCard
          variant="distraction"
          title="Tetap Nyaman & Fokus"
          message={`Terdeteksi membuka ${activeDistraction.app_name} saat ${Math.ceil(
            activeDistraction.remaining_pomo_sec / 60,
          )}m tersisa pada sesi fokus.`}
          durationSec={popupPrefs.autoDismissSec + 2}
          pauseOnHover={popupPrefs.pauseOnHover}
          actions={[
            {
              label: 'Kembali Fokus',
              primary: true,
              onClick: () => clearDistraction(),
            },
            {
              label: 'Snooze 5m',
              onClick: async () => {
                await commands.snoozeDistractionShield(5);
                clearDistraction();
              },
            },
          ]}
          onDismiss={clearDistraction}
        />
      )}
    </div>
  );
};
