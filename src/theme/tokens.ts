/**
 * Design Tokens for FinPulse (Dark Mode default + Light Mode).
 * Includes Vietnam stock market color semantics and tabular-nums typography.
 */

export type ThemeMode = 'dark' | 'light';

export interface ThemePalette {
  mode: ThemeMode;
  bg: {
    primary: string;
    surface: string;
    elevated: string;
  };
  border: {
    subtle: string;
    strong: string;
  };
  text: {
    primary: string;
    secondary: string;
    muted: string;
  };
  accent: {
    brand: string;
    brandSoft: string;
    warning: string;
  };
  stock: {
    ceiling: string;
    floor: string;
    ref: string;
    up: string;
    down: string;
    neutral: string;
    upBg: string;
    downBg: string;
    refBg: string;
    ceilingBg: string;
    floorBg: string;
  };
  exchange: {
    HOSE: string;
    HNX: string;
    UPCOM: string;
    default: string;
  };
}

export const darkPalette: ThemePalette = {
  mode: 'dark',
  bg: {
    primary: '#0B0F17',
    surface: '#131A26',
    elevated: '#1C2536',
  },
  border: {
    subtle: '#1E293B',
    strong: '#334155',
  },
  text: {
    primary: '#F8FAFC',
    secondary: '#94A3B8',
    muted: '#64748B',
  },
  accent: {
    brand: '#3B82F6',
    brandSoft: 'rgba(59, 130, 246, 0.16)',
    warning: '#F59E0B',
  },
  stock: {
    ceiling: '#C084FC',
    floor: '#22D3EE',
    ref: '#FACC15',
    up: '#22C55E',
    down: '#EF4444',
    neutral: '#64748B',
    upBg: 'rgba(34, 197, 94, 0.14)',
    downBg: 'rgba(239, 68, 68, 0.14)',
    refBg: 'rgba(250, 204, 21, 0.14)',
    ceilingBg: 'rgba(192, 132, 252, 0.16)',
    floorBg: 'rgba(34, 211, 238, 0.16)',
  },
  exchange: {
    HOSE: '#3B82F6',
    HNX: '#8B5CF6',
    UPCOM: '#F59E0B',
    default: '#64748B',
  },
};

export const lightPalette: ThemePalette = {
  mode: 'light',
  bg: {
    primary: '#F8FAFC',
    surface: '#FFFFFF',
    elevated: '#F1F5F9',
  },
  border: {
    subtle: '#E2E8F0',
    strong: '#CBD5E1',
  },
  text: {
    primary: '#0F172A',
    secondary: '#475569',
    muted: '#94A3B8',
  },
  accent: {
    brand: '#2563EB',
    brandSoft: 'rgba(37, 99, 235, 0.12)',
    warning: '#D97706',
  },
  stock: {
    ceiling: '#9333EA',
    floor: '#0891B2',
    ref: '#CA8A04',
    up: '#16A34A',
    down: '#DC2626',
    neutral: '#64748B',
    upBg: 'rgba(22, 163, 74, 0.12)',
    downBg: 'rgba(220, 38, 38, 0.12)',
    refBg: 'rgba(202, 138, 4, 0.12)',
    ceilingBg: 'rgba(147, 51, 234, 0.12)',
    floorBg: 'rgba(8, 145, 178, 0.12)',
  },
  exchange: {
    HOSE: '#2563EB',
    HNX: '#7C3AED',
    UPCOM: '#D97706',
    default: '#64748B',
  },
};

export const getThemePalette = (mode: ThemeMode): ThemePalette =>
  mode === 'dark' ? darkPalette : lightPalette;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  full: 9999,
} as const;

export const typography = {
  tabularNums: {
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  sizes: {
    xs: 11,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 20,
    xxl: 26,
  },
} as const;
