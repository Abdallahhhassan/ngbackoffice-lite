import { getPath } from './path.js';
import type { FilterValue, ListParams, ListResult, Row } from './types.js';

/**
 * Applies search, filters, sorting and paging to an array, the way a server would.
 * Used by the browser provider for the demo, and handy for unit-testing your own provider.
 */
export function queryRows<T extends Row>(
  rows: readonly T[],
  params: ListParams,
  searchFields: readonly string[] = [],
): ListResult<T> {
  let out = rows.slice();

  const term = params.search?.trim().toLowerCase();
  if (term) {
    out = out.filter((row) =>
      searchFields.some((f) => String(getPath(row, f) ?? '').toLowerCase().includes(term)),
    );
  }

  for (const [field, value] of Object.entries(params.filters ?? {})) {
    if (isEmptyFilter(value)) continue;
    out = out.filter((row) => matches(getPath(row, field), value));
  }

  if (params.sort) {
    const dir = params.order === 'desc' ? -1 : 1;
    const key = params.sort;
    out.sort((a, b) => compare(getPath(a, key), getPath(b, key)) * dir);
  }

  const total = out.length;
  const size = Math.max(1, params.pageSize);
  const start = (Math.max(1, params.page) - 1) * size;
  return { data: out.slice(start, start + size), total };
}

export function isEmptyFilter(value: FilterValue | undefined | null): boolean {
  if (value === undefined || value === null || value === '') return true;
  if (typeof value === 'object') {
    return (value.from === undefined || value.from === '') && (value.to === undefined || value.to === '');
  }
  return false;
}

function matches(cell: unknown, value: FilterValue): boolean {
  if (typeof value === 'boolean') return Boolean(cell) === value;
  if (typeof value === 'string') {
    if (Array.isArray(cell)) return cell.map(String).includes(value);
    // Exact match for select-like values, substring for free text with a leading '~'.
    if (value.startsWith('~')) return String(cell ?? '').toLowerCase().includes(value.slice(1).toLowerCase());
    return String(cell ?? '') === value;
  }
  const { from, to } = value;
  if (cell === undefined || cell === null || cell === '') return false;
  if (typeof from === 'number' || typeof to === 'number') {
    const n = Number(cell);
    if (from !== undefined && from !== '' && n < Number(from)) return false;
    if (to !== undefined && to !== '' && n > Number(to)) return false;
    return true;
  }
  // Date ranges compare ISO strings; `to` includes the whole day.
  const s = String(cell);
  if (from && s < String(from)) return false;
  if (to && s.slice(0, 10) > String(to).slice(0, 10)) return false;
  return true;
}

export function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null || a === '') return 1;
  if (b === undefined || b === null || b === '') return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return a === b ? 0 : a ? -1 : 1;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
}
