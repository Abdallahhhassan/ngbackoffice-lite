import { queryRows } from './query.js';
import type { DataProvider, ListParams, ListResult, Row } from './types.js';

/** The slice of the Web Storage API the store needs, so tests can pass a fake. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface MemoryStoreOptions {
  /** Initial records per resource. Called when nothing is saved yet, or on reset(). */
  seed: () => Record<string, Row[]>;
  /** Search fields per resource, usually taken from the resource definitions. */
  searchFields?: Record<string, string[]>;
  /** Saves changes so the demo survives a refresh. Leave out for a pure in-memory store. */
  storage?: KeyValueStorage;
  storageKey?: string;
  /** Fake network delay in ms, so loading states show in the demo. */
  latency?: number;
}

/**
 * A complete DataProvider that keeps data in the browser. The live demo runs on it, so it
 * needs no server. It is also a good stand-in while your API isn't ready yet.
 */
export class MemoryStore implements DataProvider {
  private data: Record<string, Row[]>;
  private readonly key: string;

  constructor(private readonly opts: MemoryStoreOptions) {
    this.key = opts.storageKey ?? 'nb-demo-data';
    this.data = this.load() ?? opts.seed();
  }

  async list<T extends Row>(resource: string, params: ListParams): Promise<ListResult<T>> {
    await this.delay();
    const rows = this.table(resource) as T[];
    const result = queryRows(rows, params, this.opts.searchFields?.[resource] ?? []);
    return { data: result.data.map(clone), total: result.total };
  }

  async get<T extends Row>(resource: string, id: Row['id']): Promise<T> {
    await this.delay();
    const row = this.table(resource).find((r) => String(r.id) === String(id));
    if (!row) throw new NotFound(resource, id);
    return clone(row) as T;
  }

  async create<T extends Row>(resource: string, input: Partial<T>): Promise<T> {
    await this.delay();
    const rows = this.table(resource);
    const now = new Date().toISOString();
    const row = { createdAt: now, updatedAt: now, ...input, id: input.id ?? this.nextId(rows) } as Row;
    rows.unshift(row);
    this.save();
    return clone(row) as T;
  }

  async update<T extends Row>(resource: string, id: Row['id'], input: Partial<T>): Promise<T> {
    await this.delay();
    const rows = this.table(resource);
    const i = rows.findIndex((r) => String(r.id) === String(id));
    if (i < 0) throw new NotFound(resource, id);
    rows[i] = { ...rows[i], ...input, id: rows[i].id, updatedAt: new Date().toISOString() };
    this.save();
    return clone(rows[i]) as T;
  }

  async remove(resource: string, id: Row['id']): Promise<void> {
    await this.delay();
    this.data[resource] = this.table(resource).filter((r) => String(r.id) !== String(id));
    this.save();
  }


  /** Puts the seed data back. Wired to "Reset demo data" in the demo. */
  reset(): void {
    this.data = this.opts.seed();
    this.opts.storage?.removeItem(this.key);
  }

  /** Direct read access for dashboard widgets that aggregate (sum of sales and so on). */
  all<T extends Row>(resource: string): readonly T[] {
    return this.table(resource) as T[];
  }

  private table(resource: string): Row[] {
    return (this.data[resource] ??= []);
  }

  private nextId(rows: Row[]): Row['id'] {
    const numeric = rows.map((r) => Number(r.id)).filter(Number.isFinite);
    if (numeric.length === rows.length) return (numeric.length ? Math.max(...numeric) : 0) + 1;
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  }

  private load(): Record<string, Row[]> | null {
    const raw = this.opts.storage?.getItem(this.key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Record<string, Row[]>;
    } catch {
      return null;
    }
  }

  private save(): void {
    try {
      this.opts.storage?.setItem(this.key, JSON.stringify(this.data));
    } catch {
      // Storage full or blocked (private mode). The demo keeps working in memory.
    }
  }

  private delay(): Promise<void> {
    const ms = this.opts.latency ?? 0;
    return ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve();
  }
}

export class NotFound extends Error {
  readonly status = 404;
  constructor(resource: string, id: Row['id']) {
    super(`${resource} ${id} not found`);
    this.name = 'NotFound';
  }
}

function clone<T>(v: T): T {
  return structuredClone(v);
}
