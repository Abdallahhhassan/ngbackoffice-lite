import { computed, inject, Injectable, Pipe, PipeTransform, signal } from '@angular/core';
import { formatMoney } from '../../engine/core/format';
import { en, type TranslationKey } from './en';

export type Locale = 'en';

/**
 * Small i18n layer built on signals. Lite ships English only: every interface string lives in
 * `en.ts`, so changing wording means editing one file. (NgBackoffice Pro adds a full Arabic
 * translation with right-to-left layout and instant language switching.)
 */
@Injectable({ providedIn: 'root' })
export class I18n {
  readonly locale = signal<Locale>('en');
  readonly dir = computed<'ltr' | 'rtl'>(() => 'ltr');
  /** BCP 47 tag for number, money and date formatting. */
  readonly intlLocale = computed(() => 'en-US');

  /** Interface string by key. */
  t(key: TranslationKey, params?: Record<string, string | number>): string {
    let s: string = en[key] ?? key;
    if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }

  /** Content text (resource labels, options). Returned as written. */
  text(s: string | undefined): string {
    return s ?? '';
  }

  number(n: number, opts?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(this.intlLocale(), opts).format(n);
  }

  money(n: number, currency = 'USD', compact = false): string {
    return formatMoney(n, currency, this.intlLocale(), compact);
  }

  date(iso: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
    if (!iso) return '';
    const d = iso instanceof Date ? iso : new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat(this.intlLocale(), opts).format(d);
  }
}

/** `{{ 'nav.dashboard' | t }}` or `{{ 'list.range' | t: { from, to, total } }}`. */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18n);
  transform(key: TranslationKey, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}
