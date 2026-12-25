import { provideHttpClient } from '@angular/common/http';
import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { DEPLOY } from './deploy';
import { APP_CONFIG } from './app.config.tokens';
import { routes } from './app.routes';
import { provideBackoffice } from './engine/backoffice';
import { browserProvider } from './engine/providers/browser.provider';
import { RESOURCE_LIST } from './resources';
import { demoSeed } from './resources/demo-data';

/**
 * The demo runs entirely in the browser. To use your API, replace the `default` provider:
 *
 *   providers: { default: () => new RestProvider({ baseUrl: '/api' }) }
 *
 * docs/data-providers.md has details.
 */
const demoStore = browserProvider({ resources: RESOURCE_LIST, seed: () => demoSeed() });

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
      ...(DEPLOY.useHash ? [withHashLocation()] : []),
    ),
    provideHttpClient(),
    provideBackoffice({
      resources: RESOURCE_LIST,
      providers: { default: demoStore },
    }),
    {
      provide: APP_CONFIG,
      useValue: { demo: true, currency: 'USD', resetDemo: () => demoStore.reset() },
    },
  ],
};
