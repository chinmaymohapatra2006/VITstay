import { ValidationError } from './errors.js';

export function ensurePlainObject(value: unknown, message = 'Request body must be a JSON object'): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ValidationError(message);
  }
  return value as Record<string, unknown>;
}

export function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${fieldName} is required`);
  }
  return value.trim();
}

export function optionalTrimmedString(value: unknown, fieldName: string): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function requireEnumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fieldName: string
): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw new ValidationError(`${fieldName} must be one of: ${allowed.join(', ')}`);
  }
  return value as T;
}

export function requireFiniteInteger(
  value: unknown,
  fieldName: string,
  min?: number,
  max?: number
): number {
  const num = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isInteger(num) || !Number.isFinite(num)) {
    throw new ValidationError(`${fieldName} must be a valid integer`);
  }
  if (min !== undefined && num < min) {
    throw new ValidationError(`${fieldName} must be at least ${min}`);
  }
  if (max !== undefined && num > max) {
    throw new ValidationError(`${fieldName} must be at most ${max}`);
  }
  return num;
}

export function requireValidCalendarDate(value: unknown, fieldName: string): string {
  const dateStr = requireNonEmptyString(value, fieldName);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new ValidationError(`${fieldName} must be in YYYY-MM-DD format`);
  }
  const [yStr, mStr, dStr] = dateStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new ValidationError(`${fieldName} is not a valid calendar date`);
  }
  return dateStr;
}

export function getLocalTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function requireValidPhone(value: unknown, fieldName: string): string {
  const phone = requireNonEmptyString(value, fieldName);
  const digitCount = (phone.match(/\d/g) ?? []).length;
  if (phone.length < 8 || phone.length > 20 || !/^[+\d\s()-]+$/.test(phone) || digitCount < 7) {
    throw new ValidationError(`${fieldName} must be a valid phone number (at least 7 digits, 8-20 characters)`);
  }
  return phone;
}
