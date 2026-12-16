/**
 * Vietnamese mobile phone normalization, validation, display formatting, and masking utilities.
 */

export function normalizeVnPhone(raw: string): string {
  const trimmed = raw.trim();
  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';

  if (trimmed.startsWith('+84') || (!digits.startsWith('0') && digits.startsWith('84'))) {
    digits = `0${digits.slice(2)}`;
  }

  return digits.slice(0, 10);
}

export function isValidVnPhone(phone: string): boolean {
  const normalized = normalizeVnPhone(phone);
  return /^0(3|5|7|8|9)\d{8}$/.test(normalized);
}

export function formatVnPhoneDisplay(phone: string): string {
  const d = normalizeVnPhone(phone);
  if (d.length <= 4) return d;
  if (d.length <= 7) return `${d.slice(0, 4)} ${d.slice(4)}`;
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7, 10)}`;
}

export function maskVnPhone(phone: string): string {
  const d = normalizeVnPhone(phone);
  if (d.length < 7) return formatVnPhoneDisplay(d);
  return `${d.slice(0, 4)} *** ${d.slice(-3)}`;
}
