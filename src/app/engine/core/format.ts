import type { FieldDef } from './types.js';

/**
 * Turns a raw value into display text for tables and detail pages.
 * Select and boolean labels come from the caller so they can be translated.
 */
export function formatValue(
  field: FieldDef,
  value: unknown,
  opts: { locale: string; currency?: string; yes?: string; no?: string } = { locale: 'en-US' },
): string {
  if (value === undefined || value === null || value === '') return '';
  const locale = opts.locale;
  switch (field.type) {
    case 'money':
      return formatMoney(Number(value), field.currency ?? opts.currency ?? 'USD', locale);
    case 'number':
      return new Intl.NumberFormat(locale).format(Number(value));
    case 'percent':
      return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(
        Number(value) / 100,
      );
    case 'date':
      return safeDate(value, locale, { dateStyle: 'medium' });
    case 'datetime':
      return safeDate(value, locale, { dateStyle: 'medium', timeStyle: 'short' });
    case 'boolean':
      return value ? (opts.yes ?? 'Yes') : (opts.no ?? 'No');
    case 'select':
      return field.options?.find((o) => o.value === value)?.label ?? String(value);
    case 'tags':
      return Array.isArray(value) ? value.join(', ') : String(value);
    default:
      return typeof value === 'object' ? JSON.stringify(value) : String(value);
  }
}

function safeDate(value: unknown, locale: string, o: Intl.DateTimeFormatOptions): string {
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? String(value) : new Intl.DateTimeFormat(locale, o).format(d);
}

/**
 * Money as "$1,234.50". Arabic ICU data writes "US$" with the number, which reads as "$US" in a
 * right-to-left line, so for Arabic the amount is written the English way inside a left-to-right
 * isolate. Swap this function to change how every amount in the app looks.
 */
export function formatMoney(n: number, currency: string, locale: string, compact = false): string {
  const rtl = /^(ar|he|fa|ur)\b/.test(locale);
  const text = new Intl.NumberFormat(rtl ? 'en-US' : locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 1 : 2,
  }).format(n);
  return rtl ? `\u2066${text}\u2069` : text;
}
