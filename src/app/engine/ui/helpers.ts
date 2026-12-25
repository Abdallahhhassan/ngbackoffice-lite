import type { FieldDef, ResourceDef, Tone } from '../core';

/** Badge colors per tone. Uses the semantic tokens, so dark mode just works. */
export const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-line/60 text-fg',
  brand: 'bg-brand-soft text-brand',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
};

export function fieldOf(def: ResourceDef, key: string): FieldDef {
  const f = def.fields.find((x) => x.key === key);
  if (!f) throw new Error(`NgBackoffice: resource "${def.name}" has no field "${key}".`);
  return f;
}

export function formFields(def: ResourceDef): FieldDef[] {
  return def.fields.filter((f) => !f.readOnly && !f.hideInForm);
}

export function isNumeric(f: FieldDef): boolean {
  return f.type === 'number' || f.type === 'money' || f.type === 'percent';
}

/** Best-effort message from any thrown value (HttpErrorResponse, Error, string). */
export function messageOf(err: unknown, fallback: string): string {
  if (typeof err === 'string') return err;
  const e = err as { error?: { message?: string }; message?: string; status?: number } | null;
  if (e?.status === 0) return fallback;
  return e?.error?.message || e?.message || fallback;
}
