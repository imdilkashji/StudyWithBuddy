/** 
 * StudyWithBuddy Design Tokens — Bright, Cool, Rich "Playful Notebook & Stationery" Aesthetic
 * Features warm cream paper backgrounds, crisp midnight ink typography, vibrant candy & highlighter accents,
 * tactile washi tape, paper clips, ruled lines, and bouncy motion tokens.
 */

export type ColorThemeKey =
  | 'bright_notebook'
  | 'sunshine_stationery'
  | 'cyber_pop'
  | 'pastel_candy'
  | 'matcha_mint'
  | 'neon_teal'
  | 'cyber_purple'
  | 'sunset_rose';

export type ColorModeKey = 'light' | 'dark';

export function getThemeColors(
  themeKey: ColorThemeKey = 'bright_notebook',
  modeKey: ColorModeKey = 'light'
) {
  const isDark = modeKey === 'dark';

  const baseColors = isDark
    ? {
        // Playful Chalkboard / Midnight Notebook
        bg: '#14141F',
        bgElevated: '#1D1D2C',
        surface: '#242436',
        surfaceHover: '#2E2E44',
        surfaceCard: '#1D1D2C',
        border: 'rgba(255,255,255,0.12)',
        borderStrong: 'rgba(255,255,255,0.24)',
        text: '#FFFFFF',
        textSecondary: '#CBD5E1',
        textMuted: '#94A3B8',
        overlay: 'rgba(0,0,0,0.75)',
        paperRuledLine: 'rgba(255,255,255,0.08)',
        paperMarginLine: 'rgba(244,63,94,0.4)',
        paperGridLine: 'rgba(255,255,255,0.06)',
      }
    : {
        // Bright Crisp Cream Paper & Rich Ink
        bg: '#FAF7F2',
        bgElevated: '#FFFFFF',
        surface: '#F4EFE6',
        surfaceHover: '#EDE5D8',
        surfaceCard: '#FFFFFF',
        border: '#E8E1D5',
        borderStrong: '#0F172A',
        text: '#0F172A',
        textSecondary: '#334155',
        textMuted: '#64748B',
        overlay: 'rgba(15,23,42,0.45)',
        paperRuledLine: '#E2E8F0',
        paperMarginLine: '#FDA4AF',
        paperGridLine: '#E2E8F0',
      };

  const accentPalettes: Record<
    ColorThemeKey,
    {
      primary: string;
      primaryDark: string;
      primaryGlow: string;
      secondary: string;
      secondaryGlow: string;
      accentCoral: string;
      accentYellow: string;
    }
  > = {
    bright_notebook: {
      primary: '#0284C7', // Electric Sky Ink
      primaryDark: '#0369A1',
      primaryGlow: 'rgba(2,132,199,0.25)',
      secondary: '#8B5CF6', // Royal Grape Purple
      secondaryGlow: 'rgba(139,92,246,0.25)',
      accentCoral: '#FF3366', // Strawberry Bubblegum
      accentYellow: '#FACC15', // Sunbeam Highlighter
    },
    sunshine_stationery: {
      primary: '#EA580C', // Tangerine Washi
      primaryDark: '#C2410C',
      primaryGlow: 'rgba(234,88,12,0.25)',
      secondary: '#F59E0B', // Sunshine Gold
      secondaryGlow: 'rgba(245,158,11,0.25)',
      accentCoral: '#F43F5E',
      accentYellow: '#FDE047',
    },
    cyber_pop: {
      primary: '#06B6D4', // Vibrant Cyan
      primaryDark: '#0891B2',
      primaryGlow: 'rgba(6,182,212,0.35)',
      secondary: '#D946EF', // Electric Fuchsia
      secondaryGlow: 'rgba(217,70,239,0.35)',
      accentCoral: '#FF0055',
      accentYellow: '#FFE600',
    },
    pastel_candy: {
      primary: '#EC4899', // Cotton Candy
      primaryDark: '#DB2777',
      primaryGlow: 'rgba(236,72,153,0.25)',
      secondary: '#A855F7', // Lilac Pop
      secondaryGlow: 'rgba(168,85,247,0.25)',
      accentCoral: '#FB7185',
      accentYellow: '#FEF08A',
    },
    matcha_mint: {
      primary: '#059669', // Fresh Matcha
      primaryDark: '#047857',
      primaryGlow: 'rgba(5,150,105,0.25)',
      secondary: '#0D9488', // Sage Teal
      secondaryGlow: 'rgba(13,148,136,0.25)',
      accentCoral: '#F43F5E',
      accentYellow: '#FDE047',
    },
    neon_teal: {
      primary: '#0D9488',
      primaryDark: '#0F766E',
      primaryGlow: 'rgba(13,148,136,0.3)',
      secondary: '#7C3AED',
      secondaryGlow: 'rgba(124,58,237,0.3)',
      accentCoral: '#FF3366',
      accentYellow: '#FACC15',
    },
    cyber_purple: {
      primary: '#7C3AED',
      primaryDark: '#6D28D9',
      primaryGlow: 'rgba(124,58,237,0.3)',
      secondary: '#EC4899',
      secondaryGlow: 'rgba(236,72,153,0.3)',
      accentCoral: '#FF0055',
      accentYellow: '#FBBF24',
    },
    sunset_rose: {
      primary: '#E11D48',
      primaryDark: '#BE123C',
      primaryGlow: 'rgba(225,29,72,0.3)',
      secondary: '#EA580C',
      secondaryGlow: 'rgba(234,88,12,0.3)',
      accentCoral: '#FF3366',
      accentYellow: '#F59E0B',
    },
  };

  const palette = accentPalettes[themeKey] || accentPalettes.bright_notebook;

  return {
    ...baseColors,
    primary: palette.primary,
    primaryDark: palette.primaryDark,
    primaryGlow: palette.primaryGlow,
    secondary: palette.secondary,
    secondaryGlow: palette.secondaryGlow,
    teal: palette.primary,
    tealDark: palette.primaryDark,
    tealGlow: palette.primaryGlow,
    purple: palette.secondary,
    purpleDark: palette.secondary,
    purpleGlow: palette.secondaryGlow,
    coral: palette.accentCoral,
    yellow: palette.accentYellow,
    pink: palette.accentCoral,
    mint: '#10B981',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    orange: '#FB923C',
    sky: '#0284C7',
    lavender: '#A855F7',

    // Stationery Specific Tokens
    stationery: {
      paperCream: '#FAF7F2',
      paperCard: '#FFFFFF',
      paperRuled: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
      paperMargin: isDark ? 'rgba(244,63,94,0.4)' : '#FDA4AF',
      paperGrid: isDark ? 'rgba(255,255,255,0.06)' : '#E2E8F0',
      washiYellow: '#FEF08A',
      washiPink: '#FECDD3',
      washiCyan: '#BAE6FD',
      washiMint: '#BBF7D0',
      washiPurple: '#E9D5FF',
      washiOrange: '#FED7AA',
      stickyYellow: isDark ? '#3E3414' : '#FEF9C3',
      stickyPink: isDark ? '#3E1925' : '#FFE4E6',
      stickyCyan: isDark ? '#112C3E' : '#E0F2FE',
      stickyMint: isDark ? '#143423' : '#DCFCE7',
      clipSilver: '#94A3B8',
      clipGold: '#F59E0B',
      clipPink: '#FF3366',
      clipCyan: '#0284C7',
      clipMint: '#10B981',
      clipPurple: '#8B5CF6',
    },
  };
}

export const colors = getThemeColors('bright_notebook', 'light');

export const gradients = {
  teal: ['#0284C7', '#0EA5E9'] as const,
  purple: ['#8B5CF6', '#A855F7'] as const,
  hero: ['#0284C7', '#8B5CF6'] as const,
  coral: ['#FF3366', '#FB7185'] as const,
  sunshine: ['#FACC15', '#FB923C'] as const,
  mint: ['#10B981', '#34D399'] as const,
  progress: ['#FF3366', '#0284C7'] as const,
  washi: ['#FEF08A', '#FED7AA'] as const,
  candy: ['#EC4899', '#8B5CF6'] as const,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  notebook: 18,
  pill: 9999,
  full: 9999,
} as const;

export const borderRadius = radius;

export const typography = {
  hero: { fontSize: 28, fontWeight: '800' as const, letterSpacing: -0.5 },
  h1: { fontSize: 24, fontWeight: '800' as const, letterSpacing: -0.3 },
  h2: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2 },
  h3: { fontSize: 17, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyBold: { fontSize: 15, fontWeight: '700' as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 18 },
  captionBold: { fontSize: 13, fontWeight: '700' as const, lineHeight: 18 },
  small: { fontSize: 11, fontWeight: '600' as const },
  handwritten: { fontSize: 14, fontWeight: '600' as const, letterSpacing: 0.2 },
};

export const shadows = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  pop: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sticky: {
    shadowColor: '#78350F',
    shadowOffset: { width: 2, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  },
  glowTeal: {
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  glowPurple: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  glowCoral: {
    shadowColor: '#FF3366',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
};
