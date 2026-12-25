import { inject, Injectable, signal } from '@angular/core';
import { getPath, type Row } from '../core';
import { ResourceRegistry } from '../backoffice';

/**
 * Looks up the label for a related record (an order's customer name, say) and caches it.
 * Requests made in the same tick are batched per resource, so a table page costs one
 * round of lookups, not one per cell.
 */
@Injectable({ providedIn: 'root' })
export class RelationLabels {
  private readonly registry = inject(ResourceRegistry);
  private readonly cache = signal<Record<string, string>>({});
  private readonly pending = new Map<string, Set<string>>();
  private scheduled = false;

  label(resource: string, labelField: string, id: unknown): string | undefined {
    if (id === undefined || id === null || id === '') return '';
    const key = `${resource}:${id}`;
    const hit = this.cache()[key];
    if (hit !== undefined) return hit;
    this.queue(resource, labelField, String(id));
    return undefined;
  }

  /** Seeds the cache, e.g. after a relation picker loaded options. */
  remember(resource: string, labelField: string, rows: Row[]) {
    this.cache.update((c) => {
      const next = { ...c };
      for (const r of rows) next[`${resource}:${r.id}`] = String(getPath(r, labelField) ?? r.id);
      return next;
    });
  }

  clear() {
    this.cache.set({});
  }

  private fieldFor = new Map<string, string>();

  private queue(resource: string, labelField: string, id: string) {
    this.fieldFor.set(resource, labelField);
    let ids = this.pending.get(resource);
    if (!ids) this.pending.set(resource, (ids = new Set()));
    ids.add(id);
    if (!this.scheduled) {
      this.scheduled = true;
      queueMicrotask(() => void this.flush());
    }
  }

  private async flush() {
    this.scheduled = false;
    const batch = [...this.pending.entries()];
    this.pending.clear();
    for (const [resource, ids] of batch) {
      const labelField = this.fieldFor.get(resource) ?? 'name';
      const provider = this.registry.provider(resource);
      // Mark as loading so repeated change detection doesn't queue them again.
      this.cache.update((c) => {
        const next = { ...c };
        for (const id of ids) next[`${resource}:${id}`] ??= '…';
        return next;
      });
      const results = await Promise.allSettled([...ids].map((id) => provider.get(resource, id)));
      this.cache.update((c) => {
        const next = { ...c };
        [...ids].forEach((id, i) => {
          const r = results[i];
          next[`${resource}:${id}`] =
            r.status === 'fulfilled' ? String(getPath(r.value, labelField) ?? id) : `#${id}`;
        });
        return next;
      });
    }
  }
}
