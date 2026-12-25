import { MemoryStore, type ResourceDef, type Row } from '../core';

/**
 * A provider that keeps data in the browser (localStorage), with a fake network delay.
 * The live demo uses it, so the demo needs no server. Swap it for RestProvider when
 * your API is ready; nothing else changes.
 */
export function browserProvider(opts: {
  resources: readonly ResourceDef<any>[];
  seed: () => Record<string, Row[]>;
  latency?: number;
  storageKey?: string;
}): MemoryStore {
  const searchFields: Record<string, string[]> = {};
  for (const r of opts.resources) searchFields[r.name] = r.list.search ?? [r.titleField];
  return new MemoryStore({
    seed: opts.seed,
    searchFields,
    storage: typeof localStorage === 'undefined' ? undefined : localStorage,
    storageKey: opts.storageKey ?? 'nb-demo-data',
    latency: opts.latency ?? 250,
  });
}
