/**
 * Total Office Center (TOC) Commercial ERP - Client-Side Validation Utilities
 * Mirrors Laravel FormRequest rules for strict dual-layer validation.
 */

export const ETIN_REGEX = /^\d{12}$/;
export const BD_PHONE_REGEX = /^(?:\+8801|01)[3-9]\d{8}$/;

/**
 * Validate Bangladeshi 12-digit numeric e-TIN.
 */
export function validateETIN(value, required = true) {
  const cleaned = String(value ?? '').trim();
  if (!cleaned) {
    return required ? '12-digit e-TIN is required.' : null;
  }
  if (!/^\d+$/.test(cleaned)) {
    return 'e-TIN must contain digits only (0-9), exactly 12 digits.';
  }
  if (!ETIN_REGEX.test(cleaned)) {
    return `e-TIN must be an exact 12-digit number (currently ${cleaned.length} digit${cleaned.length === 1 ? '' : 's'}).`;
  }
  return null;
}

/**
 * Validate Bangladeshi phone format: 01[3-9]XXXXXXXX or +8801[3-9]XXXXXXXX.
 */
export function validateBDPhone(value, required = true) {
  const cleaned = String(value ?? '').trim();
  if (!cleaned || cleaned === '+8801') {
    return required ? 'Bangladeshi phone number is required.' : null;
  }
  if (!BD_PHONE_REGEX.test(cleaned)) {
    return 'Enter a valid BD mobile number (e.g. 01712345678 or +8801712345678).';
  }
  return null;
}

/**
 * Validate non-negative numeric field (>= 0).
 */
export function validateNonNegative(value, label = 'Amount', required = true) {
  if (value === '' || value === null || value === undefined) {
    return required ? `${label} is required.` : null;
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return `${label} must be a valid number.`;
  }
  if (num < 0) {
    return `${label} cannot be negative.`;
  }
  return null;
}

/**
 * Validate positive numeric field (>= min).
 */
export function validatePositive(value, label = 'Value', min = 1) {
  if (value === '' || value === null || value === undefined) {
    return `${label} is required.`;
  }
  const num = Number(value);
  if (Number.isNaN(num)) {
    return `${label} must be a valid number.`;
  }
  if (num < min) {
    return `${label} must be at least ${min}.`;
  }
  return null;
}

/**
 * Validate electricity sub-meter readings (non-negative & current >= previous).
 */
export function validateMeterReadings(prevVal, currVal) {
  const errors = {};
  const prevErr = validateNonNegative(prevVal, 'Previous reading');
  if (prevErr) errors.prev_meter_unit = prevErr;

  const currErr = validateNonNegative(currVal, 'Current reading');
  if (currErr) {
    errors.curr_meter_unit = currErr;
  } else if (!prevErr && Number(currVal) < Number(prevVal)) {
    errors.curr_meter_unit = 'Current meter reading must be greater than or equal to previous reading.';
  }
  return errors;
}

/**
 * Validate lease date range (end_date strictly after start_date).
 */
export function validateDateRange(startDate, endDate) {
  const errors = {};
  if (!startDate) errors.start_date = 'Commencement date is required.';
  if (!endDate) errors.end_date = 'Expiration date is required.';
  if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
    errors.end_date = 'Expiration date must be after the commencement date.';
  }
  return errors;
}

/**
 * Extract structured field errors and top-level message from an Axios/Laravel error.
 */
export function extractApiErrors(err, fallback = 'Request failed. Please verify inputs.') {
  const data = err?.response?.data;
  const fieldErrors = {};
  if (data?.errors && typeof data.errors === 'object') {
    Object.entries(data.errors).forEach(([key, msgs]) => {
      fieldErrors[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
    });
  }
  const firstFieldMsg = Object.values(fieldErrors)[0];
  const message = data?.message || firstFieldMsg || err?.message || fallback;
  return { message, fieldErrors };
}
