/**
 * Pure Luhn (Mod-10) checksum validation utilities for payment card numbers.
 * Runs 100% locally in browser memory with zero external dependencies.
 */

/**
 * Strips spaces and hyphens from a candidate card string.
 * @param {string} value
 * @returns {string}
 */
export function normalizeCardDigits(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\s-]/g, '');
}

/**
 * Validates a numeric string using the Luhn (ISO/IEC 7812) checksum algorithm.
 * Rejects non-digit strings, inputs shorter than 2 digits, and all-zero sequences.
 *
 * @param {string} value - Raw or formatted card number string
 * @returns {boolean}
 */
export function isValidLuhn(value) {
  const digits = normalizeCardDigits(value);

  if (!/^\d{2,}$/.test(digits)) {
    return false;
  }

  // Reject degenerate all-zero sequences (e.g., "0000000000000000")
  if (/^0+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = digits.charCodeAt(i) - 48;

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Validates both standard payment card digit length (13–19) and Luhn checksum.
 * @param {string} value
 * @returns {boolean}
 */
export function isValidCardNumber(value) {
  const digits = normalizeCardDigits(value);
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }
  return isValidLuhn(digits);
}

/**
 * Infers the card network label from IIN/BIN prefix for audit tooltips.
 * @param {string} value
 * @returns {string}
 */
export function detectCardBrand(value) {
  const digits = normalizeCardDigits(value);
  if (/^4\d{12}(?:\d{3})?(?:\d{3})?$/.test(digits)) return 'Visa';
  if (/^(?:5[1-5]\d{14}|2(?:2[2-9]\d{2}|[3-6]\d{3}|7[01]\d{2}|720\d)\d{10})$/.test(digits)) {
    return 'Mastercard';
  }
  if (/^3[47]\d{13}$/.test(digits)) return 'American Express';
  if (/^6(?:011|5\d{2}|4[4-9]\d|22\d)\d{12,15}$/.test(digits)) return 'Discover / RuPay';
  if (/^(?:60|6521|6522)\d{12,15}$/.test(digits)) return 'RuPay';
  return 'Payment Card';
}
