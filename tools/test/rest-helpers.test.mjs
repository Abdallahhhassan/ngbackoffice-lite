import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultFilterParams, defaultParseErrors, defaultParseList } from '../../out-core/index.js';

const headers = (h = {}) => ({ get: (n) => h[n] ?? null });

test('list shapes', () => {
  assert.deepEqual(defaultParseList([{ id: 1 }], headers()), { data: [{ id: 1 }], total: 1 });
  assert.equal(defaultParseList([{ id: 1 }], headers({ 'X-Total-Count': '57' })).total, 57);
  assert.equal(defaultParseList({ data: [{ id: 1 }], total: 9 }, headers()).total, 9);
  assert.equal(defaultParseList({ items: [{ id: 1 }, { id: 2 }] }, headers()).total, 2);
  assert.equal(defaultParseList({ results: [], count: 0 }, headers()).total, 0);
  assert.equal(defaultParseList({ data: [{ id: 1 }], meta: { total: 40 } }, headers()).total, 40);
});

test('filter params', () => {
  assert.deepEqual(defaultFilterParams('status', 'paid'), { status: 'paid' });
  assert.deepEqual(defaultFilterParams('paid', true), { paid: 'true' });
  assert.deepEqual(defaultFilterParams('total', { from: 10, to: 50 }), { total_gte: '10', total_lte: '50' });
  assert.deepEqual(defaultFilterParams('date', { from: '2026-01-01' }), { date_gte: '2026-01-01' });
  assert.deepEqual(defaultFilterParams('name', '~ab'), { name_like: 'ab' });
});

test('validation error shapes', () => {
  assert.deepEqual(defaultParseErrors({ errors: { email: ['is taken'] } }), { email: 'is taken' });
  assert.deepEqual(defaultParseErrors({ errors: [{ field: 'sku', message: 'bad' }] }), { sku: 'bad' });
  assert.deepEqual(defaultParseErrors({ issues: [{ path: ['address', 'city'], message: 'Required' }] }), { 'address.city': 'Required' });
  assert.equal(defaultParseErrors({ message: 'nope' }), null);
  assert.equal(defaultParseErrors(null), null);
});
