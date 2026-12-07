/**
 * Pure numeric input sanitization, parsing, and blur-clamping helpers.
 * Solves the classic React numeric <input> bugs:
 *  - Stuck "0" that cannot be backspaced
 *  - Leading zeros like "0500" when typing over "0"
 *  - Mid-typing min/max clamping that corrupts multi-digit entry (e.g. typing "35" into a min=18 field)
 *  - Pasting currency strings like "₹ 2,50,000"
 */

export interface NumericSanitizeOptions {
  allowDecimal?: boolean;
  allowNegative?: boolean;
  maxDecimals?: number;
}

/**
 * Clean a user-typed or pasted string into a valid editable draft string.
 * Allows empty string "", lone "-", lone ".", or "0." during active typing.
 */
export function sanitizeNumericDraft(
  raw: string,
  opts: NumericSanitizeOptions = {}
): string {
  const { allowDecimal = true, allowNegative = false, maxDecimals = 4 } = opts;

  // Strip currency symbols, spaces, and thousands commas (e.g. pasted "₹ 2,50,000")
  let cleaned = raw.replace(/[₹$€£,\s]/g, '');

  // Preserve leading minus only if allowed
  let negative = false;
  if (allowNegative && cleaned.startsWith('-')) {
    negative = true;
    cleaned = cleaned.slice(1);
  }
  cleaned = cleaned.replace(/-/g, '');

  // Keep only digits and optionally the first decimal point
  if (allowDecimal) {
    let seenDot = false;
    let out = '';
    for (const ch of cleaned) {
      if (ch >= '0' && ch <= '9') {
        out += ch;
      } else if (ch === '.' && !seenDot) {
        seenDot = true;
        out += '.';
      }
    }
    cleaned = out;
  } else {
    cleaned = cleaned.replace(/[^0-9]/g, '');
  }

  // Strip redundant leading zeros before digits (e.g., "05" -> "5", "000" -> "0", keep "0." intact)
  if (cleaned.length > 1 && cleaned.startsWith('0') && cleaned[1] !== '.') {
    cleaned = cleaned.replace(/^0+(?=\d)/, '');
  }

  // Enforce max decimal digits if present
  if (allowDecimal && cleaned.includes('.')) {
    const [intPart, decPart] = cleaned.split('.');
    cleaned = `${intPart}.${decPart.slice(0, Math.max(0, maxDecimals))}`;
  }

  return (negative ? '-' : '') + cleaned;
}

/**
 * Parse a draft string into a finite number, or null if incomplete/empty ("", "-", ".").
 */
export function parseNumericDraft(draft: string): number | null {
  if (!draft || draft === '-' || draft === '.' || draft === '-.') return null;
  const n = Number(draft);
  return Number.isFinite(n) ? n : null;
}

/**
 * Finalize and clamp a draft string when the user blurs or commits (Enter).
 */
export function commitNumericDraft(
  draft: string,
  opts: {
    min?: number;
    max?: number;
    fallbackValue?: number;
    allowDecimal?: boolean;
  }
): number {
  const { min, max, fallbackValue, allowDecimal = true } = opts;
  const parsed = parseNumericDraft(draft);

  let resolved: number;
  if (parsed === null) {
    if (fallbackValue !== undefined) {
      resolved = fallbackValue;
    } else if (min !== undefined && min > 0) {
      resolved = min;
    } else {
      resolved = 0;
    }
  } else {
    resolved = parsed;
  }

  if (!allowDecimal) {
    resolved = Math.round(resolved);
  }
  if (min !== undefined && resolved < min) resolved = min;
  if (max !== undefined && resolved > max) resolved = max;
  return resolved;
}

/**
 * Format a finite number cleanly for display when the input is NOT focused.
 */
export function formatNumericDisplay(
  value: number,
  opts: { formatIndian?: boolean; allowDecimal?: boolean } = {}
): string {
  if (!Number.isFinite(value)) return '0';
  if (opts.formatIndian) {
    return value.toLocaleString('en-IN', {
      maximumFractionDigits: opts.allowDecimal === false ? 0 : 4,
    });
  }
  return String(value);
}

/**
 * Produce an inline range-validation message if the user's live draft is outside [min, max].
 */
export function getRangeValidationError(
  draft: string,
  min?: number,
  max?: number
): string | null {
  const parsed = parseNumericDraft(draft);
  if (parsed === null) return null;
  if (min !== undefined && parsed < min) {
    return `Min ${min.toLocaleString('en-IN')}`;
  }
  if (max !== undefined && parsed > max) {
    return `Max ${max.toLocaleString('en-IN')}`;
  }
  return null;
}
