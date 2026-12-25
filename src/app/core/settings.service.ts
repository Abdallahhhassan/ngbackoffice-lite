import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

export interface AppSettings {
  company: string;
  currency: string;
  timezone: string;
  density: 'comfortable' | 'compact';
  brand: string | null;
  notifyOrders: boolean;
  notifyStock: boolean;
  notifyWeekly: boolean;
}

const KEY = 'nb-settings';
const DEFAULTS: AppSettings = {
  company: 'NgBackoffice Store',
  currency: 'USD',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  density: 'comfortable',
  brand: null,
  notifyOrders: true,
  notifyStock: true,
  notifyWeekly: false,
};

/** Workspace settings, kept in localStorage. Swap load/save for API calls to keep them server-side. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly doc = inject(DOCUMENT);
  readonly value = signal<AppSettings>({ ...DEFAULTS, ...this.load() });

  constructor() {
    this.apply(this.value());
  }

  save(next: AppSettings) {
    this.value.set(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    this.apply(next);
  }

  /** Density and brand color take effect at once, everywhere. */
  apply(s: AppSettings) {
    const root = this.doc.documentElement;
    root.classList.toggle('compact', s.density === 'compact');
    if (s.brand) {
      root.style.setProperty('--color-brand', s.brand);
      root.style.setProperty('--color-brand-hover', s.brand);
    } else {
      root.style.removeProperty('--color-brand');
      root.style.removeProperty('--color-brand-hover');
    }
  }

  private load(): Partial<AppSettings> {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<AppSettings>;
    } catch {
      return {};
    }
  }
}
