/**
 * White-Label Brand Hygiene Sanitizer.
 * Strips or neutralizes any third-party brand references at the data adapter layer
 * before payloads reach Zustand stores or UI components.
 */

const FORBIDDEN_BRAND_PATTERN =
  /\b(finbox|fireant|psca|ssi|tcbs|vndirect|cafef|vietstock)\b/gi;

const FORBIDDEN_DOMAIN_PATTERN =
  /https?:\/\/[^\s]*\b(finbox|fireant|psca|ssi|tcbs|vndirect|cafef|vietstock)\b[^\s]*/gi;

const SENSITIVE_META_KEYS = new Set([
  'source',
  'author',
  'description',
  'account',
  'logoUrl',
  'logo_url',
]);

export const INTERNAL_BRAND_NAME = 'FinPulse';
export const NEUTRAL_DEMO_EMAIL = 'trader.demo@example.com';

/**
 * Checks whether a string contains any prohibited third-party brand keyword.
 */
export function containsThirdPartyBrand(input: string): boolean {
  FORBIDDEN_BRAND_PATTERN.lastIndex = 0;
  return FORBIDDEN_BRAND_PATTERN.test(input);
}

/**
 * Replaces prohibited third-party brand keywords/URLs in text with neutral terms.
 */
export function sanitizeBrandText(input: string): string {
  if (!input) {
    return input;
  }

  let cleaned = input.replace(FORBIDDEN_DOMAIN_PATTERN, '');
  cleaned = cleaned.replace(FORBIDDEN_BRAND_PATTERN, INTERNAL_BRAND_NAME);
  return cleaned.trim();
}

/**
 * Recursively sanitizes objects, arrays, and strings at the service boundary.
 * Strips mock metadata keys starting with `_` when `stripMeta` is enabled.
 */
export function sanitizePayload<T>(
  payload: T,
  options: { stripMeta?: boolean } = {}
): T {
  const { stripMeta = false } = options;

  if (typeof payload === 'string') {
    return sanitizeBrandText(payload) as unknown as T;
  }

  if (Array.isArray(payload)) {
    return payload.map((item) =>
      sanitizePayload(item, options)
    ) as unknown as T;
  }

  if (payload !== null && typeof payload === 'object') {
    const inputObj = payload as Record<string, unknown>;
    const sanitizedObj: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(inputObj)) {
      if (stripMeta && key.startsWith('_')) {
        continue;
      }

      if (SENSITIVE_META_KEYS.has(key) && typeof value === 'string') {
        if (key === 'logoUrl' || key === 'logo_url') {
          sanitizedObj[key] = containsThirdPartyBrand(value) ? '' : value;
        } else if (key === 'account' && containsThirdPartyBrand(value)) {
          sanitizedObj[key] = NEUTRAL_DEMO_EMAIL;
        } else {
          sanitizedObj[key] = sanitizeBrandText(value);
        }
        continue;
      }

      sanitizedObj[key] = sanitizePayload(value, options);
    }

    return sanitizedObj as T;
  }

  return payload;
}
