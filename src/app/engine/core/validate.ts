import type { FieldDef } from './types.js';

/** Message keys the UI translates. Params fill `{min}`, `{max}` and so on. */
export interface FieldError {
  key: 'required' | 'email' | 'url' | 'min' | 'max' | 'minLength' | 'maxLength' | 'pattern' | 'number';
  params?: Record<string, string | number>;
  /** Used as-is for `pattern`, which carries its own message. */
  message?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks one value against a field's rules. Returns null when it's fine. */
export function validateField(field: FieldDef, value: unknown): FieldError | null {
  const empty =
    value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
  if (empty) return field.required && field.type !== 'boolean' ? { key: 'required' } : null;

  switch (field.type) {
    case 'email':
      if (!EMAIL.test(String(value))) return { key: 'email' };
      break;
    case 'url':
      try {
        const u = new URL(String(value));
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return { key: 'url' };
      } catch {
        return { key: 'url' };
      }
      break;
    case 'number':
    case 'money':
    case 'percent': {
      const n = Number(value);
      if (!Number.isFinite(n)) return { key: 'number' };
      if (field.min !== undefined && n < field.min) return { key: 'min', params: { min: field.min } };
      if (field.max !== undefined && n > field.max) return { key: 'max', params: { max: field.max } };
      break;
    }
  }

  if (typeof value === 'string') {
    if (field.minLength !== undefined && value.length < field.minLength) {
      return { key: 'minLength', params: { min: field.minLength } };
    }
    if (field.maxLength !== undefined && value.length > field.maxLength) {
      return { key: 'maxLength', params: { max: field.maxLength } };
    }
    if (field.pattern && !new RegExp(field.pattern.regex).test(value)) {
      return { key: 'pattern', message: field.pattern.message };
    }
  }
  return null;
}

/** Validates a whole record. Returns field key → error for every field that fails. */
export function validateRecord(fields: readonly FieldDef[], data: Record<string, unknown>) {
  const errors: Record<string, FieldError> = {};
  for (const f of fields) {
    if (f.readOnly || f.hideInForm) continue;
    const err = validateField(f, data[f.key]);
    if (err) errors[f.key] = err;
  }
  return errors;
}
