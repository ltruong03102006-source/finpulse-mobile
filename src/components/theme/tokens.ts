import React, { createContext, useContext } from 'react';
import { useColorScheme, type ViewStyle } from 'react-native';

export type UiThemeMode = 'light' | 'dark';

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999,
} as const;

export const elevation = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 5,
  },
} as const;

export const touchTarget = {
  minHeight: 44,
  minWidth: 44,
} as const;

export interface SemanticPalette {
  mode: UiThemeMode;
  bgPrimary: string;
  bgSurface: string;
  bgElevated: string;
  borderSubtle: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  brand: string;
  brandSoft: string;
  warning: string;
  warningSoft: string;
}

export const DARK_SEMANTIC_TOKENS: SemanticPalette = {
  mode: 'dark',
  bgPrimary: '#0B0F17',
  bgSurface: '#131A26',
  bgElevated: '#1C2536',
  borderSubtle: '#1E293B',
  borderStrong: '#334155',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  brand: '#3B82F6',
  brandSoft: 'rgba(59, 130, 246, 0.16)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.16)',
};

export const LIGHT_SEMANTIC_TOKENS: SemanticPalette = {
  mode: 'light',
  bgPrimary: '#F8FAFC',
  bgSurface: '#FFFFFF',
  bgElevated: '#F1F5F9',
  borderSubtle: '#E2E8F0',
  borderStrong: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  brand: '#2563EB',
  brandSoft: 'rgba(37, 99, 235, 0.12)',
  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',
};

const UiThemeModeContext = createContext<UiThemeMode | null>(null);

export const UiThemeModeProvider = UiThemeModeContext.Provider;

/**
 * Resolves the active theme mode from GluestackUIProvider context or system color scheme.
 */
export function useUiThemeMode(): UiThemeMode {
  const ctxMode = useContext(UiThemeModeContext);
  const sysScheme = useColorScheme();
  if (ctxMode) {
    return ctxMode;
  }
  return sysScheme === 'light' ? 'light' : 'dark';
}

export function getSemanticTokens(mode: UiThemeMode): SemanticPalette {
  return mode === 'light' ? LIGHT_SEMANTIC_TOKENS : DARK_SEMANTIC_TOKENS;
}

export function useSemanticTokens(): SemanticPalette {
  const mode = useUiThemeMode();
  return getSemanticTokens(mode);
}

/**
 * Unified Soft Card styling shared across Portfolio & Cash sections:
 * Light mode uses white surface + subtle shadow; Dark mode uses bgElevated + subtle border.
 */
export function getSoftCardStyle(tokens: SemanticPalette): ViewStyle {
  if (tokens.mode === 'light') {
    return {
      backgroundColor: tokens.bgSurface,
      borderColor: tokens.borderSubtle,
      borderWidth: 1,
      borderRadius: 20,
      padding: spacing.lg,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
      elevation: 1,
    };
  }
  return {
    backgroundColor: tokens.bgElevated,
    borderColor: tokens.borderStrong,
    borderWidth: 1,
    borderRadius: 20,
    padding: spacing.lg,
    ...elevation.none,
  };
}
