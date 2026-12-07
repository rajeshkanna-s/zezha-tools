import React, { useState, useEffect, useRef } from 'react';
import {
  sanitizeNumericDraft,
  parseNumericDraft,
  commitNumericDraft,
  formatNumericDisplay,
  getRangeValidationError,
} from '@/utils/numericInput';

export interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange' | 'type' | 'min' | 'max' | 'step'
  > {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Value committed on blur if the user leaves the input completely empty. */
  fallbackValue?: number;
  /** Allow decimals (default true). Set false for integer-only inputs like age, years, count. */
  allowDecimal?: boolean;
  /** Allow negative numbers (defaults to true automatically when min < 0). */
  allowNegative?: boolean;
  /** Format with Indian thousands separators (e.g. 2,50,000) when blurred. */
  formatIndian?: boolean;
  /** Max fractional digits allowed while typing (default 4). */
  maxDecimals?: number;
  /** Emit live validation text (e.g. "Min 18") if out of range while typing. */
  onValidationChange?: (error: string | null) => void;
}

/**
 * Drop-in numeric input that never traps users on "0", never mid-keystroke clamps
 * multi-digit numbers (like typing "35" into an age field), strips leading zeros,
 * supports pasting currency/comma-formatted numbers, and clamps cleanly on blur/Enter.
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  min,
  max,
  fallbackValue,
  allowDecimal = true,
  allowNegative,
  formatIndian = false,
  maxDecimals = 4,
  onValidationChange,
  onFocus,
  onBlur,
  onKeyDown,
  className = '',
  ...rest
}) => {
  const negAllowed = allowNegative ?? (min !== undefined && min < 0);
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string>(() =>
    formatNumericDisplay(value, { formatIndian, allowDecimal })
  );
  const lastPropValueRef = useRef<number>(value);

  // Sync display whenever external value changes while not actively typing
  useEffect(() => {
    if (!focused) {
      setDraft(formatNumericDisplay(value, { formatIndian, allowDecimal }));
      onValidationChange?.(null);
    } else if (value !== lastPropValueRef.current) {
      // External change (e.g. clicking a preset button or dragging slider while focused elsewhere)
      const parsedCur = parseNumericDraft(draft);
      if (parsedCur !== value) {
        setDraft(String(value));
      }
    }
    lastPropValueRef.current = value;
  }, [value, focused, formatIndian, allowDecimal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    // Switch from formatted display (e.g. "2,50,000") to clean editable raw digits
    const rawStr = Number.isFinite(value) ? String(value) : '';
    setDraft(rawStr);
    // If value is 0, auto-select it so typing immediately replaces "0" smoothly
    if (value === 0) {
      const target = e.currentTarget;
      requestAnimationFrame(() => {
        try {
          target.select();
        } catch {
          // ignore
        }
      });
    }
    onFocus?.(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = sanitizeNumericDraft(e.target.value, {
      allowDecimal,
      allowNegative: negAllowed,
      maxDecimals,
    });
    setDraft(cleaned);

    const rangeErr = getRangeValidationError(cleaned, min, max);
    onValidationChange?.(rangeErr);

    const parsed = parseNumericDraft(cleaned);
    if (parsed !== null) {
      // Only push live updates when within valid range (or no range specified)
      // so out-of-range intermediate keystrokes like "3" (while typing "35") don't clobber state!
      const withinMin = min === undefined || parsed >= min;
      const withinMax = max === undefined || parsed <= max;
      if (withinMin && withinMax) {
        lastPropValueRef.current = parsed;
        onChange(parsed);
      }
    } else if (cleaned === '' && (min === undefined || min <= 0)) {
      // Clearing a 0-allowed field updates live math cleanly to 0 while keeping the box empty
      const emptyVal = fallbackValue ?? 0;
      if ((min === undefined || emptyVal >= min) && (max === undefined || emptyVal <= max)) {
        lastPropValueRef.current = emptyVal;
        onChange(emptyVal);
      }
    }
  };

  const finalize = () => {
    const committed = commitNumericDraft(draft, {
      min,
      max,
      fallbackValue,
      allowDecimal,
    });
    lastPropValueRef.current = committed;
    onChange(committed);
    setDraft(formatNumericDisplay(committed, { formatIndian, allowDecimal }));
    onValidationChange?.(null);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    finalize();
    onBlur?.(e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      finalize();
      e.currentTarget.blur();
    }
    onKeyDown?.(e);
  };

  const liveError = focused ? getRangeValidationError(draft, min, max) : null;

  return (
    <input
      {...rest}
      type="text"
      inputMode={allowDecimal ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={draft}
      onFocus={handleFocus}
      onChange={handleChange}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      aria-invalid={Boolean(liveError)}
      className={`${className} ${
        liveError ? 'ring-2 ring-rose-400 border-rose-400' : ''
      }`.trim()}
    />
  );
};
