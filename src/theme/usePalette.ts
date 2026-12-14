import { useThemeStore } from '@/store/useThemeStore';
import { getThemePalette, type ThemePalette } from './tokens';

/**
 * Returns the active FinPulse ThemePalette and theme switcher actions.
 */
export function usePalette(): {
  palette: ThemePalette;
  isDark: boolean;
  toggleTheme: () => void;
} {
  const mode = useThemeStore((s) => s.mode);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  return {
    palette: getThemePalette(mode),
    isDark: mode === 'dark',
    toggleTheme,
  };
}
