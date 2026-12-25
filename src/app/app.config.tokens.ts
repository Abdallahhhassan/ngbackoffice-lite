import { InjectionToken } from '@angular/core';

export interface AppConfig {
  /** Shows demo-only controls: role switcher, reset demo data, demo sign-in hint. */
  demo: boolean;
  /** Called by "Reset demo data". */
  resetDemo?: () => void;
  /** Default currency for money fields when a resource doesn't set one. */
  currency: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('App config');
