import type React from 'react';
import { StyleSheet } from 'react-native';

const RN_ONLY_KEYS = [
  'numberOfLines',
  'maxFontSizeMultiplier',
  'allowFontScaling',
  'ellipsizeMode',
  'selectable',
] as const;

export function flattenWebStyle(
  style: unknown,
  extra?: React.CSSProperties
): React.CSSProperties | undefined {
  if (!style && !extra) return undefined;
  const flat = (style ? StyleSheet.flatten(style as any) : undefined) as
    | Record<string, any>
    | undefined;
  if (!flat && !extra) return undefined;

  const css: Record<string, any> = flat ? { ...flat } : {};

  if (css.paddingHorizontal !== undefined) {
    css.paddingLeft = css.paddingLeft ?? css.paddingHorizontal;
    css.paddingRight = css.paddingRight ?? css.paddingHorizontal;
    delete css.paddingHorizontal;
  }
  if (css.paddingVertical !== undefined) {
    css.paddingTop = css.paddingTop ?? css.paddingVertical;
    css.paddingBottom = css.paddingBottom ?? css.paddingVertical;
    delete css.paddingVertical;
  }
  if (css.marginHorizontal !== undefined) {
    css.marginLeft = css.marginLeft ?? css.marginHorizontal;
    css.marginRight = css.marginRight ?? css.marginHorizontal;
    delete css.marginHorizontal;
  }
  if (css.marginVertical !== undefined) {
    css.marginTop = css.marginTop ?? css.marginVertical;
    css.marginBottom = css.marginBottom ?? css.marginVertical;
    delete css.marginVertical;
  }
  if (Array.isArray(css.fontVariant)) {
    if (css.fontVariant.includes('tabular-nums')) {
      css.fontVariantNumeric = 'tabular-nums';
    }
    delete css.fontVariant;
  }

  return extra ? ({ ...css, ...extra } as React.CSSProperties) : (css as React.CSSProperties);
}

export function sanitizeWebTextProps<T extends Record<string, any>>(
  props: T
): Omit<T, (typeof RN_ONLY_KEYS)[number]> & { style?: React.CSSProperties } {
  const clean: Record<string, any> = { ...props };
  const numberOfLines = clean.numberOfLines;
  for (const key of RN_ONLY_KEYS) {
    delete clean[key];
  }
  const extra: React.CSSProperties | undefined =
    numberOfLines === 1
      ? {
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }
      : undefined;
  clean.style = flattenWebStyle(props.style, extra);
  return clean as any;
}

export function sanitizeWebViewProps<T extends Record<string, any>>(
  props: T
): T & { style?: React.CSSProperties } {
  const clean: Record<string, any> = { ...props };
  clean.style = flattenWebStyle(props.style);
  return clean as any;
}
