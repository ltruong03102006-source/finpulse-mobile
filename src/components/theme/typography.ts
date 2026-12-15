import type { TextStyle } from 'react-native';

/**
 * Standardized Vietnamese typography scale (minimum 11pt, inputs minimum 16pt).
 */
export const typeScale = {
  caption: {
    fontSize: 12,
    lineHeight: 16,
  },
  bodySmall: {
    fontSize: 14,
    lineHeight: 20,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 22,
  },
  title: {
    fontSize: 20,
    lineHeight: 28,
  },
  display: {
    fontSize: 28,
    lineHeight: 36,
  },
  micro: {
    fontSize: 11,
    lineHeight: 15,
  },
  input: {
    fontSize: 16,
    lineHeight: 22,
  },
} as const satisfies Record<string, TextStyle>;

export const tabularNumsStyle: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const NUMERIC_FONT_MULTIPLIER = 1.15;
export const TEXT_FONT_MULTIPLIER = 1.25;
