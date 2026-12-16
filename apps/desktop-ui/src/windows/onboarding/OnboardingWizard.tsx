import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Palette,
  PawPrint,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { commands } from '../../bindings';
import { ROAMING_PET_SPECIES } from '../../companions/RoamingTaskbarPet';
import { useMochiStore } from '../../store/useMochiStore';
import { LAUNCH_THEMES } from '../../themes/themeCatalog';

const HERO_THEME_IDS = [
  'gabus_denim',
  'papan_gabus_polaroid',
  'natal_gabus',
  'minimal_hitam_crt',
  'retro_pop_polka',
  'mochi_cat_cafe',
];

export const OnboardingWizard: React.FC = () => {
  const {
    onboardingOpen,
    setOnboardingOpen,
    profile,
    settings,
    roamingPet,
    updateSettings,
    refreshBootstrap,
  } = useMochiStore();

  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState(profile?.display_name ?? 'Teman Fokus');
  const [language, setLanguage] = useState(settings?.accessibility.language ?? 'id');
  const [selectedTheme, setSelectedTheme] = useState(
    settings?.wallpaper.theme_id ?? 'retro_pop_polka',
  );
  const [petSpecies, setPetSpecies] = useState(roamingPet?.pet_species ?? 'cat_calico');
  const [petName, setPetName] = useState(roamingPet?.pet_name ?? 'Mochi');
  const [safeZone, setSafeZone] = useState(profile?.icon_safe_zone ?? 'left');
  const [safeMargin, setSafeMargin] = useState(profile?.icon_safe_margin_px ?? 116);
  const [icalUrl, setIcalUrl] = useState('');
  const [calMessage, setCalMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const heroThemes = useMemo(
    () =>
      HERO_THEME_IDS.map((id) => LAUNCH_THEMES.find((t) => t.id === id)).filter(
        (t): t is NonNullable<typeof t> => Boolean(t),
      ),
    [],
  );

  if (!onboardingOpen) return null;

  const handleSelectThemeLive = async (themeId: string) => {
    setSelectedTheme(themeId);
    if (!settings) return;
    const theme = LAUNCH_THEMES.find((t) => t.id === themeId);
    await updateSettings({
      ...settings,
      wallpaper: {
        ...settings.wallpaper,
        theme_id: themeId,
        ui_skin_pack: theme?.skinPack ?? 'mochi-glass',
      },
    });
  };

  const handleAddIcal = async () => {
    if (!icalUrl.trim()) return;
    const res = await commands.addIcalUrlSource('Kalender Pribadi', icalUrl.trim());
    if (res.status === 'ok') {
      setCalMessage('Tersimpan! Kalender siap disinkronkan di latar belakang.');
      setIcalUrl('');
      await refreshBootstrap();
    } else {
      setCalMessage('URL belum valid atau gagal dijangkau, kamu bisa atur nanti di Pengaturan.');
    }
  };

  const finishWizard = async (skipAll = false) => {
    setSaving(true);
    try {
      if (!skipAll) {
        if (settings) {
          const theme = LAUNCH_THEMES.find((t) => t.id === selectedTheme);
          await updateSettings({
            ...settings,
            accessibility: { ...settings.accessibility, language },
            wallpaper: {
              ...settings.wallpaper,
              theme_id: selectedTheme,
              ui_skin_pack: theme?.skinPack ?? settings.wallpaper.ui_skin_pack,
            },
          });
        }
        if (roamingPet) {
          await commands.updateRoamingPetConfig({
            ...roamingPet,
            is_enabled: true,
            pet_species: petSpecies,
            pet_name: petName.trim() || 'Mochi',
          });
        }
        await commands.updateV2Personalization({
          display_name: displayName.trim() || 'Teman Fokus',
          poster_quote: null,
          poster_quote_line_2: null,
          poster_image_path: null,
          icon_safe_zone: safeZone,
          icon_safe_margin_px: safeMargin,
          animations_enabled: null,
          onboarding_completed: true,
          show_greeting_pill: null,
        });
      } else {
        await commands.updateV2Personalization({
          display_name: null,
          poster_quote: null,
          poster_quote_line_2: null,
          poster_image_path: null,
          icon_safe_zone: null,
          icon_safe_margin_px: null,
          animations_enabled: null,
          onboarding_completed: true,
          show_greeting_pill: null,
        });
      }
      await commands.playUiSfx('pomo_finish');
      await refreshBootstrap();
      setOnboardingOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[92] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div
        className="relative w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col"
        style={{
          background: 'var(--surface-widget)',
          color: 'var(--text-primary)',
          border: 'var(--border-width, 2px) solid var(--border-widget, rgba(43,30,26,0.18))',
          boxShadow: 'var(--shadow-widget, 0 24px 60px rgba(0,0,0,0.28))',
        }}
      >
        {/* Top Progress Header */}
        <div
          className="px-5 py-4 flex items-center justify-between border-b"
          style={{
            borderColor: 'var(--border-subtle, rgba(0,0,0,0.08))',
            background: 'var(--surface-widget-header, var(--surface-interactive))',
          }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" />
            <span className="text-sm font-bold">
              Selamat Datang di NovaWalldesk v3.0 • Langkah {step} dari 5
            </span>
          </div>
          <button
            type="button"
            onClick={() => void finishWizard(true)}
            className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 cursor-pointer"
          >
            Lewati <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Progress dots */}
        <div className="px-5 pt-3 flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-1.5 flex-1 rounded-full transition-all"
              style={{
                background:
                  n <= step ? 'var(--accent-primary)' : 'var(--surface-interactive)',
              }}
            />
          ))}
        </div>

        {/* Step Body */}
        <div className="p-6 min-h-[290px] flex flex-col justify-between gap-4">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-lg font-extrabold">
                <User className="w-5 h-5 text-[var(--accent-primary)]" />
                Kenalan yuk! Siapa namamu?
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Namamu akan tampil di papan kemajuan harian, jurnal, dan sapaan pendampingmu.
              </p>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Masukkan nama panggilanmu..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border border-black/15 bg-white/75 text-[#2B1E1A] outline-none focus:border-[var(--accent-primary)]"
              />
              <div>
                <div className="text-xs font-bold mb-1.5">Bahasa Antarmuka</div>
                <div className="flex gap-2">
                  {[
                    { id: 'id', label: 'Bahasa Indonesia' },
                    { id: 'en', label: 'English' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLanguage(opt.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        language === opt.id
                          ? 'bg-[var(--accent-primary)] text-white border-transparent'
                          : 'border-black/15 opacity-80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-lg font-extrabold">
                <Palette className="w-5 h-5 text-[var(--accent-primary)]" />
                Pilih Papan Tema Pertamamu
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Klik tema untuk melihat pratinjau langsung. Kamu selalu bisa mengganti di antara 24 tema kapan saja!
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {heroThemes.map((t) => {
                  const active = selectedTheme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => void handleSelectThemeLive(t.id)}
                      className={`p-2 rounded-xl text-left border-2 transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--accent-primary)] scale-[1.02]'
                          : 'border-black/10 hover:border-black/25'
                      }`}
                    >
                      <div
                        className="h-12 rounded-lg mb-1.5 border border-black/10"
                        style={{ background: t.previewGradient }}
                      />
                      <div className="text-xs font-bold truncate">{t.name}</div>
                      <div className="text-[10px] text-[var(--text-secondary)] truncate">
                        {t.styleLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-lg font-extrabold">
                <PawPrint className="w-5 h-5 text-[var(--accent-primary)]" />
                Adopsi Pet Taskbar Kamu
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Pet ini akan berjalan santai di atas taskbar Windows tanpa mengganggu klik aplikasimu.
              </p>
              <div className="grid grid-cols-4 gap-2">
                {ROAMING_PET_SPECIES.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setPetSpecies(sp.id)}
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border-2 text-left cursor-pointer ${
                      petSpecies === sp.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15'
                        : 'border-black/10 hover:border-black/25'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
              <div>
                <div className="text-xs font-bold mb-1">Beri Nama Pet</div>
                <input
                  type="text"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-semibold border border-black/15 bg-white/75 text-[#2B1E1A] outline-none"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-lg font-extrabold">
                <Monitor className="w-5 h-5 text-[var(--accent-primary)]" />
                Atur Zona Aman Ikon Desktop
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Pilih di sisi mana ikon desktop Windowsmu berada agar widget stationery otomatis bergeser rapi dan tidak menumpuk di atas ikon.
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'left', label: 'Rata Kiri', desc: 'Ikon desktop di kiri' },
                  { id: 'right', label: 'Rata Kanan', desc: 'Ikon desktop di kanan' },
                  { id: 'none', label: 'Bebas', desc: 'Penuh seluruh layar' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSafeZone(opt.id)}
                    className={`p-3 rounded-xl border-2 text-left cursor-pointer ${
                      safeZone === opt.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12'
                        : 'border-black/10'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{opt.label}</div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      {opt.desc}
                    </div>
                  </button>
                ))}
              </div>
              {safeZone !== 'none' && (
                <div>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span>Lebar Margin Aman Ikon</span>
                    <span className="tabular-nums">{safeMargin}px</span>
                  </div>
                  <input
                    type="range"
                    min={64}
                    max={260}
                    step={4}
                    value={safeMargin}
                    onChange={(e) => setSafeMargin(Number(e.target.value))}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-lg font-extrabold">
                <CalendarDays className="w-5 h-5 text-[var(--accent-primary)]" />
                Sinkronisasi Kalender (Opsional)
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Semua agenda & jurnal tetap 100% jalan offline di laptopmu. Jika ingin melihat jadwal Google Calendar / Outlook di widget kalender, tempel tautan Private iCal (`.ics`) di sini — atau langsung klik Selesai!
              </p>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={icalUrl}
                  onChange={(e) => setIcalUrl(e.target.value)}
                  placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
                  className="flex-1 px-3 py-2 rounded-xl text-xs border border-black/15 bg-white/75 text-[#2B1E1A] outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleAddIcal()}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--surface-interactive)] cursor-pointer"
                >
                  Sambungkan
                </button>
              </div>
              {calMessage && (
                <div className="text-xs font-semibold text-[var(--accent-primary)]">
                  {calMessage}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Nav */}
        <div
          className="px-5 py-3.5 border-t flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle, rgba(0,0,0,0.08))' }}
        >
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Kembali
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="mochi-tactile-btn px-4 py-1.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] text-white flex items-center gap-1 cursor-pointer"
            >
              Lanjut <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void finishWizard(false)}
              className="mochi-tactile-btn px-4 py-1.5 rounded-xl text-xs font-bold bg-[var(--accent-primary)] text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Mulai Pakai MochiDesk!'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
