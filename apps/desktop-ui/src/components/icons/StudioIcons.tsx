import React from 'react';

export type ThemeCategoryId =
  | 'all'
  | 'pegboard_wall'
  | 'pegboard_3d_desk'
  | 'kawaii_pastel'
  | 'modular_shelf'
  | 'craft_pixel'
  | 'aero_scenic'
  | 'editorial_bento'
  | 'anime'
  | 'living'
  | 'cork_photo'
  | 'stationery'
  | 'minimal_dark'
  | 'seasonal'
  | 'favorites';

export interface ThemeCategoryMeta {
  id: ThemeCategoryId;
  label: string;
}

export const THEME_CATEGORIES: readonly ThemeCategoryMeta[] = [
  { id: 'all', label: 'All' },
  { id: 'pegboard_wall', label: 'Pegboard' },
  { id: 'pegboard_3d_desk', label: '3D Desk' },
  { id: 'kawaii_pastel', label: 'Kawaii' },
  { id: 'modular_shelf', label: 'Academia' },
  { id: 'craft_pixel', label: 'Craft Pixel' },
  { id: 'aero_scenic', label: 'Frutiger Aero' },
  { id: 'editorial_bento', label: 'Bento Clean' },
  { id: 'anime', label: 'Anime' },
  { id: 'living', label: 'Cozy Cafe' },
  { id: 'cork_photo', label: 'Corkboard' },
  { id: 'stationery', label: 'Stationery' },
  { id: 'minimal_dark', label: 'Minimal Dark' },
  { id: 'seasonal', label: 'Seasonal' },
  { id: 'favorites', label: 'Favorites' },
] as const;

/**
 * Official Flagship Vector Emblem for Supernova Labs Desktop (NovaWalldesk).
 */
export const SupernovaLogoMark: React.FC<{ size?: number; className?: string }> = ({
  size = 40,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-label="Supernova Labs Desktop Logo"
  >
    <defs>
      <linearGradient id="snl-bg" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0F172A" />
        <stop offset="52%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#312E81" />
      </linearGradient>
      <linearGradient id="snl-ring" x1="6" y1="12" x2="34" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="50%" stopColor="#818CF8" />
        <stop offset="100%" stopColor="#F472B6" />
      </linearGradient>
      <linearGradient id="snl-core" x1="12" y1="10" x2="28" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="60%" stopColor="#BAE6FD" />
        <stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>
    </defs>

    {/* Precision architectural squircle chassis */}
    <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#snl-bg)" />
    <rect x="2.75" y="2.75" width="34.5" height="34.5" rx="9.25" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />

    {/* Dual tilted planetary rings representing active wallpaper + desktop layers */}
    <ellipse
      cx="20"
      cy="20"
      rx="13.5"
      ry="5.2"
      transform="rotate(-28 20 20)"
      stroke="url(#snl-ring)"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <ellipse
      cx="20"
      cy="20"
      rx="11.5"
      ry="4.4"
      transform="rotate(28 20 20)"
      stroke="rgba(186,230,253,0.45)"
      strokeWidth="1.25"
      strokeDasharray="3 2.5"
    />

    {/* 4-point Supernova star burst core */}
    <path
      d="M20 7.5L22.6 17.4L32.5 20L22.6 22.6L20 32.5L17.4 22.6L7.5 20L17.4 17.4L20 7.5Z"
      fill="url(#snl-core)"
    />
    <circle cx="20" cy="20" r="2.4" fill="#0F172A" />
    <circle cx="29.5" cy="10.5" r="1.4" fill="#FDE047" />
  </svg>
);

/**
 * Cohesive monoline + duotone studio SVG icons matched 1-to-1 with every English theme category.
 */
export const CategorySvgIcon: React.FC<{
  category: ThemeCategoryId;
  className?: string;
}> = ({ category, className = 'w-3.5 h-3.5 shrink-0' }) => {
  switch (category) {
    case 'all':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="6" height="6" rx="1.6" fill="currentColor" fillOpacity="0.16" />
          <rect x="11" y="3" width="6" height="6" rx="1.6" />
          <rect x="3" y="11" width="6" height="6" rx="1.6" />
          <rect x="11" y="11" width="6" height="6" rx="1.6" fill="currentColor" fillOpacity="0.16" />
        </svg>
      );
    case 'pegboard_wall':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <rect x="2.5" y="2.5" width="15" height="15" rx="2.5" fill="currentColor" fillOpacity="0.1" />
          <line x1="6.5" y1="5.5" x2="6.5" y2="8.5" />
          <line x1="13.5" y1="5.5" x2="13.5" y2="8.5" />
          <line x1="10" y1="9" x2="10" y2="12" />
          <line x1="6.5" y1="12" x2="6.5" y2="15" />
          <line x1="13.5" y1="12" x2="13.5" y2="15" />
        </svg>
      );
    case 'pegboard_3d_desk':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="14" height="9.5" rx="2" fill="currentColor" fillOpacity="0.14" />
          <path d="M2 16.5L4.5 13.5H15.5L18 16.5H2Z" fill="currentColor" fillOpacity="0.22" />
          <line x1="7" y1="7" x2="7" y2="9" />
          <line x1="13" y1="7" x2="13" y2="9" />
        </svg>
      );
    case 'kawaii_pastel':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 10C7 6.5 3.5 6.8 3.5 10C3.5 13.2 7 13.5 10 10Z" fill="currentColor" fillOpacity="0.18" />
          <path d="M10 10C13 6.5 16.5 6.8 16.5 10C16.5 13.2 13 13.5 10 10Z" fill="currentColor" fillOpacity="0.18" />
          <circle cx="10" cy="10" r="1.8" fill="currentColor" />
          <path d="M7.5 12.5L5.8 16.5M12.5 12.5L14.2 16.5" />
          <path d="M10 3V5" />
        </svg>
      );
    case 'modular_shelf':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="14" height="14" rx="2" fill="currentColor" fillOpacity="0.12" />
          <line x1="3" y1="10" x2="17" y2="10" />
          <line x1="10" y1="3" x2="10" y2="10" />
          <path d="M6 14V17M13.5 13V17" />
        </svg>
      );
    case 'craft_pixel':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="14" height="14" rx="2.5" strokeDasharray="2.5 2" fill="currentColor" fillOpacity="0.14" />
          <rect x="7" y="7" width="3" height="3" fill="currentColor" />
          <rect x="10" y="10" width="3" height="3" fill="currentColor" />
        </svg>
      );
    case 'aero_scenic':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <circle cx="10" cy="10" r="7" fill="currentColor" fillOpacity="0.15" />
          <path d="M6.8 6.8C7.8 5.6 9.3 5.2 10.8 5.5" />
          <path d="M5.5 12C7.8 11.2 12.2 13 14.5 11.8" />
        </svg>
      );
    case 'editorial_bento':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.18" />
          <rect x="13" y="3" width="4" height="14" rx="1.6" />
          <rect x="3" y="13" width="8" height="4" rx="1.6" />
        </svg>
      );
    case 'anime':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 5.5C7 6.8 13 6.8 17 5.5" />
          <line x1="4.5" y1="9" x2="15.5" y2="9" />
          <line x1="6.5" y1="6.2" x2="6.5" y2="17" />
          <line x1="13.5" y1="6.2" x2="13.5" y2="17" />
          <line x1="10" y1="6.2" x2="10" y2="9" />
        </svg>
      );
    case 'living':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9H13.5V13C13.5 15.2 11.8 17 9.5 17H8C5.8 17 4 15.2 4 13V9Z" fill="currentColor" fillOpacity="0.16" />
          <path d="M13.5 10H15.2C16.2 10 17 10.8 17 11.8C17 12.8 16.2 13.5 15.2 13.5H13.5" />
          <path d="M7 4.2V6.2M10.5 3.5V6" />
        </svg>
      );
    case 'cork_photo':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4.5" width="12" height="13" rx="1.8" fill="currentColor" fillOpacity="0.12" />
          <rect x="6.5" y="7" width="7" height="5.5" rx="0.8" fill="currentColor" fillOpacity="0.22" />
          <circle cx="10" cy="3.5" r="1.4" fill="currentColor" />
        </svg>
      );
    case 'stationery':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 3.5L16.5 5.5L7.5 14.5L4 16L5.5 12.5L14.5 3.5Z" fill="currentColor" fillOpacity="0.16" />
          <line x1="12" y1="6" x2="14" y2="8" />
          <line x1="4" y1="17.5" x2="16" y2="17.5" />
        </svg>
      );
    case 'minimal_dark':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15.8 11.8A6.2 6.2 0 0 1 8.2 4.2A6.2 6.2 0 1 0 15.8 11.8Z" fill="currentColor" fillOpacity="0.18" />
          <circle cx="14.5" cy="5.5" r="1" fill="currentColor" />
        </svg>
      );
    case 'seasonal':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <line x1="10" y1="2.5" x2="10" y2="17.5" />
          <line x1="3.5" y1="6.2" x2="16.5" y2="13.8" />
          <line x1="16.5" y1="6.2" x2="3.5" y2="13.8" />
          <circle cx="10" cy="10" r="2.2" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'favorites':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M10 3L12.2 7.5L17 8.2L13.5 11.6L14.3 16.5L10 14.2L5.7 16.5L6.5 11.6L3 8.2L7.8 7.5L10 3Z"
            fill="currentColor"
            fillOpacity="0.2"
          />
        </svg>
      );
  }
};

/**
 * Cohesive SVG micro-badges for Theme Cards & Pegboard Studio Hardware (replacing raw emojis).
 */
export const FeatureBadgeSvg: React.FC<{
  kind: 'peg_snap' | 'desk_3d' | 'drag_fx' | 'headphones' | 'retro_tv';
  className?: string;
}> = ({ kind, className = 'w-3 h-3 shrink-0' }) => {
  switch (kind) {
    case 'peg_snap':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="8" cy="5.5" r="2.5" fill="currentColor" fillOpacity="0.22" />
          <path d="M8 8V13.5M5.5 13.5H10.5" />
        </svg>
      );
    case 'desk_3d':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="8,2 14,5.5 8,9 2,5.5" fill="currentColor" fillOpacity="0.2" />
          <path d="M2 5.5V10.5L8 14L14 10.5V5.5M8 9V14" />
        </svg>
      );
    case 'drag_fx':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M8 2V4.5M8 11.5V14M2 8H4.5M11.5 8H14M4 4L5.6 5.6M10.4 10.4L12 12" />
          <circle cx="8" cy="8" r="2" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );
    case 'headphones':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 11V10C4 6.7 6.7 4 10 4C13.3 4 16 6.7 16 10V11" />
          <rect x="3" y="10.5" width="3.2" height="5.5" rx="1.5" fill="currentColor" fillOpacity="0.24" />
          <rect x="13.8" y="10.5" width="3.2" height="5.5" rx="1.5" fill="currentColor" fillOpacity="0.24" />
        </svg>
      );
    case 'retro_tv':
      return (
        <svg viewBox="0 0 16 16" fill="none" className={className} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="4.5" width="12" height="9" rx="2" fill="currentColor" fillOpacity="0.18" />
          <path d="M5.5 2L8 4.5L10.5 2" />
          <circle cx="11.5" cy="9" r="0.9" fill="currentColor" />
        </svg>
      );
  }
};
