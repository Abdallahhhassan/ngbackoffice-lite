import type { FilterValue, ListResult, Row } from './types.js';

/**
 * Pure helpers behind RestProvider's defaults. They live in core so they can be unit-tested
 * without Angular, and reused in your own provider.
 */
export function defaultFilterParams(field: string, value: FilterValue): Record<string, string> {
  if (typeof value === 'object') {
    const out: Record<string, string> = {};
    if (value.from !== undefined && value.from !== '') out[`${field}_gte`] = String(value.from);
    if (value.to !== undefined && value.to !== '') out[`${field}_lte`] = String(value.to);
    return out;
  }
  if (typeof value === 'string' && value.startsWith('~')) return { [`${field}_like`]: value.slice(1) };
  return { [field]: String(value) };
}

export function defaultParseList(body: unknown, headers: { get(name: string): string | null }): ListResult {
  const header = headers.get('X-Total-Count');
  const headerTotal = header !== null && header !== '' ? Number(header) : undefined;
  if (Array.isArray(body)) return { data: body as Row[], total: headerTotal ?? body.length };
  const b = (body ?? {}) as Record<string, unknown>;
  const data = (b['data'] ?? b['items'] ?? b['results'] ?? b['rows'] ?? []) as Row[];
  const meta = (b['meta'] ?? {}) as Record<string, unknown>;
  const total = Number(b['total'] ?? b['count'] ?? b['totalCount'] ?? meta['total'] ?? headerTotal ?? data.length);
  return { data, total: Number.isFinite(total) ? total : data.length };
}

/** Understands `{ errors: { field: msg } }`, `{ errors: [{ field, message }] }`, and Zod-style `{ issues: [{ path, message }] }`. */
export function defaultParseErrors(body: unknown): Record<string, string> | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  const errors = b['errors'];
  if (errors && typeof errors === 'object' && !Array.isArray(errors)) {
    for (const [k, v] of Object.entries(errors)) out[k] = Array.isArray(v) ? String(v[0]) : String(v);
  }
  const list = (Array.isArray(errors) ? errors : Array.isArray(b['issues']) ? b['issues'] : []) as Record<string, unknown>[];
  for (const e of list) {
    const path = Array.isArray(e['path']) ? (e['path'] as unknown[]).join('.') : (e['field'] ?? e['path']);
    if (path) out[String(path)] = String(e['message'] ?? 'Invalid value');
  }
  return Object.keys(out).length ? out : null;
}
