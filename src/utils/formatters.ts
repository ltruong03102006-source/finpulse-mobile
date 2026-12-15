import type { ApiErrorCode, PriceBasis } from '@/types';
import { safeBig } from './stockMath';

/**
 * Splits "HOSE:VNM" into { exchange: "HOSE", ticker: "VNM" }.
 */
export function parseInstrumentSymbol(symbol: string): {
  exchange: string;
  ticker: string;
} {
  const parts = symbol.split(':');
  if (parts.length === 2) {
    return { exchange: parts[0], ticker: parts[1] };
  }
  return { exchange: '', ticker: symbol };
}

/**
 * Extracts short ticker ("VNM") from qualified symbol ("HOSE:VNM") for VPBankS WS listId.
 */
export function extractTicker(symbol: string): string {
  return parseInstrumentSymbol(symbol).ticker;
}

/**
 * Formats integer/decimal VND string with thousands separators (e.g. "68,600").
 */
export function formatVndPrice(value: string | number | null | undefined): string {
  const num = safeBig(value);
  if (!num) {
    return '--';
  }
  const rounded = num.toFixed(0);
  return rounded.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Formats signed numeric change (e.g. "+400", "-50", "0").
 */
export function formatSignedChange(
  value: string | number | null | undefined
): string {
  const num = safeBig(value);
  if (!num) {
    return '--';
  }
  const formatted = formatVndPrice(num.abs().toString());
  if (num.gt(0)) {
    return `+${formatted}`;
  }
  if (num.lt(0)) {
    return `-${formatted}`;
  }
  return '0';
}

/**
 * Formats signed percentage (e.g. "+0.59%", "-0.17%", "0.00%").
 */
export function formatSignedPercent(
  value: string | number | null | undefined
): string {
  const num = safeBig(value);
  if (!num) {
    return '--';
  }
  const fixed = num.toFixed(2);
  if (num.gt(0)) {
    return `+${fixed}%`;
  }
  return `${fixed}%`;
}

/**
 * Formats trading volume concisely ("3.25M", "512.0K", "950").
 */
export function formatCompactVolume(
  value: string | number | null | undefined
): string {
  const num = safeBig(value);
  if (!num) {
    return '--';
  }
  const abs = num.abs();
  if (abs.gte(1_000_000_000)) {
    return `${num.div(1_000_000_000).toFixed(2)}B`;
  }
  if (abs.gte(1_000_000)) {
    return `${num.div(1_000_000).toFixed(2)}M`;
  }
  if (abs.gte(1_000)) {
    return `${num.div(1_000).toFixed(1)}K`;
  }
  return num.toFixed(0);
}

/**
 * Formats large VND financial statement values ("16,250 Tỷ", "2,450 Tỷ").
 */
export function formatFinancialVnd(
  value: string | number | null | undefined
): string {
  const num = safeBig(value);
  if (!num) {
    return '--';
  }
  const abs = num.abs();
  if (abs.gte(1_000_000_000)) {
    const billions = num.div(1_000_000_000).toFixed(1);
    return `${billions.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} Tỷ`;
  }
  if (abs.gte(1_000_000)) {
    return `${num.div(1_000_000).toFixed(1)} Tr`;
  }
  return `${formatVndPrice(num.toString())} đ`;
}

/**
 * Formats YYYY-MM-DD or ISO UTC timestamps safely, returning fallback for null dates.
 */
export function formatDateSafe(
  value: string | null | undefined,
  fallback = 'Chưa công bố'
): string {
  if (!value) {
    return fallback;
  }
  const datePart = value.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return value;
}

const API_ERROR_MESSAGES: Record<ApiErrorCode, string> = {
  invalid_query: 'Tham số truy vấn không hợp lệ.',
  invalid_filter: 'Bộ lọc dữ liệu không hợp lệ.',
  invalid_symbol: 'Mã chứng khoán không đúng định dạng.',
  invalid_symbols: 'Danh sách mã chứng khoán không hợp lệ.',
  duplicate_symbols: 'Danh sách mã bị trùng lặp.',
  invalid_interval: 'Khung thời gian nến không được hỗ trợ.',
  invalid_time_range: 'Khoảng thời gian truy vấn không hợp lệ.',
  invalid_price_basis: 'Cơ sở giá không hợp lệ.',
  invalid_adjustment_version: 'Phiên bản điều chỉnh giá không hợp lệ.',
  invalid_limit: 'Giới hạn số bản ghi không hợp lệ.',
  invalid_cursor: 'Con trỏ phân trang không hợp lệ.',
  instrument_not_found: 'Không tìm thấy hồ sơ mã chứng khoán này.',
  market_store_unavailable: 'Kho dữ liệu thị trường tạm thời gián đoạn.',
  origin_not_allowed: 'Nguồn kết nối dữ liệu trực tuyến chưa được cấp phép.',
  connection_limit_reached: 'Hệ thống đang đạt giới hạn kết nối đồng thời, vui lòng thử lại sau.',
};

export function mapApiErrorToMessage(code: ApiErrorCode): string {
  return API_ERROR_MESSAGES[code] ?? `Lỗi hệ thống (${code}).`;
}

const PRICE_BASIS_LABELS: Record<string, string> = {
  unadjusted: 'Giá chưa điều chỉnh',
  adjusted: 'Giá đã điều chỉnh',
};

/**
 * Formats an API price basis code into a user-friendly Vietnamese label.
 */
export function formatPriceBasis(basis: PriceBasis | undefined): string {
  if (!basis) {
    return 'Giá chưa điều chỉnh';
  }
  return PRICE_BASIS_LABELS[basis] ?? basis;
}
