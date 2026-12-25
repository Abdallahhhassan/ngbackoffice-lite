import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'system';
const KEY = 'nb-theme';

/**
 * Light, dark or follow the system. Dark mode swaps the color tokens in styles.css
 * (a real palette, not a CSS filter), so images and charts keep their colors.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly media = this.doc.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
  readonly mode = signal<ThemeMode>((localStorage.getItem(KEY) as ThemeMode) || 'system');
  readonly dark = signal(false);

  constructor() {
    this.apply();
    this.media?.addEventListener('change', () => this.mode() === 'system' && this.apply());
  }

  set(mode: ThemeMode) {
    this.mode.set(mode);
    localStorage.setItem(KEY, mode);
    this.apply();
  }

  toggle() {
    this.set(this.dark() ? 'light' : 'dark');
  }

  private apply() {
    const dark = this.mode() === 'dark' || (this.mode() === 'system' && !!this.media?.matches);
    this.dark.set(dark);
    this.doc.documentElement.classList.toggle('dark', dark);
  }
}
