import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { firstValueFrom, type Observable } from 'rxjs';
import {
  defaultFilterParams,
  defaultParseErrors,
  defaultParseList,
  isEmptyFilter,
  queryRows,
  ValidationFailed,
  type DataProvider,
  type FilterValue,
  type ListParams,
  type ListResult,
  type Row,
} from '../core';

export interface RestResourceOptions {
  /** URL path for this resource, relative to baseUrl. Defaults to the resource name. A function is read on every call. */
  path?: string | (() => string);
  /**
   * 'server' (default) sends page, sort, search and filters as query params.
   * 'client' fetches the whole list once per call and does the rest in the browser.
   * Use 'client' for small lists from an API that has no paging.
   */
  query?: 'server' | 'client';
  /** Field the API uses as the id, if it isn't `id` (e.g. `userId`, `_id`). */
  idField?: string;
  /** Search fields for 'client' mode. */
  searchFields?: string[];
  /** HTTP method for updates. Defaults to PATCH. */
  updateMethod?: 'PATCH' | 'PUT';
}

export interface RestProviderOptions {
  /** e.g. '/api' or 'https://api.example.com/v1'. */
  baseUrl: string;
  query?: 'server' | 'client';
  resources?: Record<string, RestResourceOptions>;
  /** Query param names for 'server' mode. Defaults: page, pageSize, sort, order, q. */
  params?: Partial<Record<'page' | 'pageSize' | 'sort' | 'order' | 'search', string>>;
  /**
   * How a filter becomes query params. The default sends `status=paid`, and ranges as
   * `total_gte=10&total_lte=50` (json-server style). Return an object of params.
   */
  filterParams?: (field: string, value: FilterValue) => Record<string, string>;
  /**
   * Reads a list response. The default understands a plain array, `{ data, total }`,
   * `{ items, total }`, `{ results, count }` and an X-Total-Count header.
   */
  parseList?: (body: unknown, headers: { get(name: string): string | null }) => ListResult;
  /** Reads field errors from a 400/422 response body. The default understands a few common shapes. */
  parseErrors?: (body: unknown) => Record<string, string> | null;
}

/**
 * Connects the engine to a REST API. Most APIs work with a few options; for anything
 * unusual, copy this file and change it. It's plain HttpClient, so your interceptors
 * (auth tokens, refresh) apply.
 */
export class RestProvider implements DataProvider {
  private readonly http = inject(HttpClient);

  constructor(private readonly opts: RestProviderOptions) {}

  async list<T extends Row>(resource: string, p: ListParams): Promise<ListResult<T>> {
    const r = this.res(resource);
    if ((r.query ?? this.opts.query ?? 'server') === 'client') {
      const all = await firstValueFrom(this.http.get<unknown>(this.url(resource)));
      const rows = this.toRows(this.parse(all, emptyHeaders).data, r);
      return queryRows(rows, p, r.searchFields ?? []) as ListResult<T>;
    }
    const names = { page: 'page', pageSize: 'pageSize', sort: 'sort', order: 'order', search: 'q', ...this.opts.params };
    let params = new HttpParams().set(names.page, p.page).set(names.pageSize, p.pageSize);
    if (p.sort) params = params.set(names.sort, p.sort).set(names.order, p.order ?? 'asc');
    if (p.search) params = params.set(names.search, p.search);
    for (const [field, value] of Object.entries(p.filters ?? {})) {
      if (isEmptyFilter(value)) continue;
      for (const [k, v] of Object.entries((this.opts.filterParams ?? defaultFilterParams)(field, value))) {
        params = params.set(k, v);
      }
    }
    const res = await firstValueFrom(this.http.get<unknown>(this.url(resource), { params, observe: 'response' }));
    const parsed = this.parse(res.body, res.headers);
    return { data: this.toRows(parsed.data, r) as T[], total: parsed.total };
  }

  async get<T extends Row>(resource: string, id: Row['id']): Promise<T> {
    const body = await this.call(() => this.http.get<Record<string, unknown>>(this.url(resource, id)));
    return this.toRow(body, this.res(resource)) as T;
  }

  async create<T extends Row>(resource: string, data: Partial<T>): Promise<T> {
    const body = await this.call(() => this.http.post<Record<string, unknown>>(this.url(resource), data));
    return this.toRow(body, this.res(resource)) as T;
  }

  async update<T extends Row>(resource: string, id: Row['id'], data: Partial<T>): Promise<T> {
    const method = this.res(resource).updateMethod ?? 'PATCH';
    const body = await this.call(() =>
      method === 'PUT'
        ? this.http.put<Record<string, unknown>>(this.url(resource, id), data)
        : this.http.patch<Record<string, unknown>>(this.url(resource, id), data),
    );
    // Some APIs return 204 on update; fall back to what we sent.
    return this.toRow(body ?? { ...data, id }, this.res(resource)) as T;
  }

  async remove(resource: string, id: Row['id']): Promise<void> {
    await this.call(() => this.http.delete(this.url(resource, id)));
  }


  private res(resource: string): RestResourceOptions {
    return this.opts.resources?.[resource] ?? {};
  }

  private url(resource: string, id?: Row['id']): string {
    const r = this.res(resource);
    const path = typeof r.path === 'function' ? r.path() : (r.path ?? resource);
    const base = this.opts.baseUrl.replace(/\/$/, '');
    return `${base}/${path.replace(/^\//, '')}${id !== undefined ? `/${encodeURIComponent(String(id))}` : ''}`;
  }

  private parse(body: unknown, headers: { get(name: string): string | null }): ListResult {
    if (this.opts.parseList) return this.opts.parseList(body, headers);
    return defaultParseList(body, headers);
  }

  private toRows(rows: Row[], r: RestResourceOptions): Row[] {
    return rows.map((x) => this.toRow(x, r));
  }

  private toRow(body: Record<string, unknown>, r: RestResourceOptions): Row {
    if (!r.idField || r.idField === 'id') return body as Row;
    return { ...body, id: body[r.idField] as Row['id'] };
  }

  /** Turns 400/422 responses into ValidationFailed so errors show on the right fields. */
  private async call<T>(fn: () => Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(fn());
    } catch (err) {
      if (err instanceof HttpErrorResponse && (err.status === 400 || err.status === 422)) {
        const fields = (this.opts.parseErrors ?? defaultParseErrors)(err.error);
        if (fields && Object.keys(fields).length) {
          throw new ValidationFailed((err.error as { message?: string })?.message ?? '', fields);
        }
      }
      throw err;
    }
  }
}

const emptyHeaders = { get: () => null };
