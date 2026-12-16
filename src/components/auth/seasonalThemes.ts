import { getMarketColors } from '../theme/marketColors';
import type { UiThemeMode } from '../theme/tokens';

export type SeasonalThemeId =
  | 'christmas_newyear'
  | 'tet_lunar'
  | 'bull_market'
  | 'classic_dark';

export interface SeasonalThemeConfig {
  id: SeasonalThemeId;
  label: string;
  headline: string;
  gradientColors: readonly [string, string, string];
  accentColor: string;
  accentSoft: string;
  avatarBg: string;
  quote: string;
  quoteAuthor: string;
}

export const SEASONAL_THEME_ORDER: readonly SeasonalThemeId[] = [
  'christmas_newyear',
  'tet_lunar',
  'bull_market',
  'classic_dark',
];

export const SEASONAL_THEMES: Record<SeasonalThemeId, SeasonalThemeConfig> = {
  christmas_newyear: {
    id: 'christmas_newyear',
    label: 'Giáng sinh & Năm mới',
    headline: 'HAPPY NEW YEAR 2027',
    gradientColors: ['#0B8A4B', '#074E3B', '#062C2B'],
    accentColor: '#34D399',
    accentSoft: 'rgba(52, 211, 153, 0.22)',
    avatarBg: '#1D4ED8',
    quote:
      'Điều duy nhất bạn có thể kiểm soát là phản ứng của chính bạn với thị trường.',
    quoteAuthor: 'Rick Santelli',
  },
  tet_lunar: {
    id: 'tet_lunar',
    label: 'Tết Nguyên Đán',
    headline: 'CHÚC MỪNG NĂM MỚI',
    gradientColors: ['#991B1B', '#7F1D1D', '#450A0A'],
    accentColor: '#FBBF24',
    accentSoft: 'rgba(251, 191, 36, 0.24)',
    avatarBg: '#B45309',
    quote:
      'Kiên nhẫn giữ kỷ luật trong từng nhịp sóng là chìa khóa bảo toàn thành quả.',
    quoteAuthor: 'Jesse Livermore',
  },
  bull_market: {
    id: 'bull_market',
    label: 'Mùa Sóng Tăng Trưởng',
    headline: 'ĐÓN SÓNG THỊ TRƯỜNG',
    gradientColors: ['#1D4ED8', '#1E3A8A', '#0F172A'],
    accentColor: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.22)',
    avatarBg: '#0284C7',
    quote:
      'Thị trường chứng khoán là công cụ chuyển tiền từ người thiếu kiên nhẫn sang người kiên nhẫn.',
    quoteAuthor: 'Warren Buffett',
  },
  classic_dark: {
    id: 'classic_dark',
    label: 'Mặc định FinPulse',
    headline: 'GIAO DỊCH THÔNG MINH',
    gradientColors: ['#162033', '#0E1523', '#070B12'],
    accentColor: '#3B82F6',
    accentSoft: 'rgba(59, 130, 246, 0.22)',
    avatarBg: '#2563EB',
    quote:
      'Rủi ro lớn nhất đến từ việc không hiểu rõ mình đang đầu tư vào điều gì.',
    quoteAuthor: 'Peter Lynch',
  },
};

export function resolveSeasonalTheme(
  themeId: SeasonalThemeId = 'christmas_newyear',
  appMode: UiThemeMode = 'dark'
): SeasonalThemeConfig {
  const base = SEASONAL_THEMES[themeId] ?? SEASONAL_THEMES.christmas_newyear;
  if (base.id !== 'classic_dark') return base;
  const marketColors = getMarketColors(appMode);
  return {
    ...base,
    accentColor: marketColors.hose,
    avatarBg: marketColors.hose,
  };
}

export function getNextSeasonalTheme(
  current: SeasonalThemeId
): SeasonalThemeId {
  const idx = SEASONAL_THEME_ORDER.indexOf(current);
  if (idx < 0) return SEASONAL_THEME_ORDER[0];
  return SEASONAL_THEME_ORDER[(idx + 1) % SEASONAL_THEME_ORDER.length];
}
