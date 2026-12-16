import type { AppSettings } from '../bindings';

/**
 * Offline local-date resolver matching Rust's `mochi_core::seasonal::resolve_seasonal_theme`.
 */
export function resolveEffectiveThemeId(settings: AppSettings | null): {
  effectiveThemeId: string;
  isSeasonalOverride: boolean;
  seasonName: string | null;
} {
  const baseId = settings?.wallpaper.base_theme_id || settings?.wallpaper.theme_id || 'dark_study_lamp';
  if (!settings?.wallpaper.auto_seasonal_enabled) {
    return { effectiveThemeId: settings?.wallpaper.theme_id || baseId, isSeasonalOverride: false, seasonName: null };
  }

  const now = new Date();
  const month = now.getMonth() + 1; // 1..12
  const day = now.getDate();

  if (month === 12 && day >= 1 && day <= 28) {
    return { effectiveThemeId: 'natal_jendela_salju', isSeasonalOverride: true, seasonName: 'Natal Salju (Des)' };
  }
  if ((month === 12 && day >= 29) || (month === 1 && day <= 5)) {
    return { effectiveThemeId: 'tahun_baru', isSeasonalOverride: true, seasonName: 'Tahun Baru' };
  }
  if ((month === 3 && day >= 20) || (month === 4 && day <= 20)) {
    return { effectiveThemeId: 'sakura_round_window', isSeasonalOverride: true, seasonName: 'Musim Semi Sakura' };
  }
  if ((month === 6 && day >= 15) || month === 7) {
    return { effectiveThemeId: 'jendela_pantai_cerah', isSeasonalOverride: true, seasonName: 'Musim Panas Pantai' };
  }
  if ((month === 10 && day >= 15) || (month === 11 && day <= 20)) {
    return { effectiveThemeId: 'kabin_gunung', isSeasonalOverride: true, seasonName: 'Musim Gugur Kabin' };
  }

  return {
    effectiveThemeId: settings?.wallpaper.theme_id || baseId,
    isSeasonalOverride: false,
    seasonName: null,
  };
}
