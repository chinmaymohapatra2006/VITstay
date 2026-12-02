import { ValidationError } from './errors.js';
export function requireNonEmptyString(value, fieldName) {
    if (typeof value !== 'string' || value.trim().length === 0) {
        throw new ValidationError(`${fieldName} is required`);
    }
    return value.trim();
}
