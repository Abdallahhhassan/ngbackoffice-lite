import { EnvironmentProviders, inject, Injectable, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import type { DataProvider, ResourceDef, Row } from './core';

export const RESOURCES = new InjectionToken<readonly ResourceDef[]>('NgBackoffice resources');
export const DATA_PROVIDERS = new InjectionToken<Record<string, DataProvider>>('NgBackoffice data providers');

export type ProviderEntry = DataProvider | (() => DataProvider);

export interface BackofficeConfig {
  resources: readonly ResourceDef<any>[];
  /**
   * Named data providers. `default` is used unless a resource sets `provider`.
   * Pass an instance, or a function that returns one. Functions run in an injection
   * context, so they can use inject(): `() => new RestProvider({ baseUrl: '/api' })`.
   */
  providers: Record<string, ProviderEntry> & { default: ProviderEntry };
}

/**
 * Registers resources and data providers. Call once in app.config.ts:
 *
 *   provideBackoffice({
 *     resources: [orders, products],
 *     providers: { default: () => new RestProvider({ baseUrl: '/api' }) },
 *   })
 */
export function provideBackoffice(config: BackofficeConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: RESOURCES, useValue: config.resources },
    {
      provide: DATA_PROVIDERS,
      useFactory: () => {
        const out: Record<string, DataProvider> = {};
        for (const [name, p] of Object.entries(config.providers)) {
          out[name] = typeof p === 'function' ? p() : p;
        }
        return out;
      },
    },
  ]);
}

/** Looks up resources and the provider each one uses. */
@Injectable({ providedIn: 'root' })
export class ResourceRegistry {
  readonly all = inject(RESOURCES);
  private readonly providers = inject(DATA_PROVIDERS);

  get(name: string): ResourceDef | undefined {
    return this.all.find((r) => r.name === name);
  }

  require(name: string): ResourceDef {
    const def = this.get(name);
    if (!def) throw new Error(`NgBackoffice: no resource named "${name}". Add it to provideBackoffice().`);
    return def;
  }

  provider(def: ResourceDef | string): DataProvider {
    const d = typeof def === 'string' ? this.require(def) : def;
    const p = this.providers[d.provider ?? 'default'];
    if (!p) throw new Error(`NgBackoffice: resource "${d.name}" uses provider "${d.provider}", which isn't registered.`);
    return p;
  }
}
