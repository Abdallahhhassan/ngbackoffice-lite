// Tests for the framework-free engine core. Run with `npm test` (compiles core with tsc first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  queryRows, validateField, validateRecord, can,
  getPath, setPath, formatValue, MemoryStore,
} from '../../out-core/index.js';

const rows = [
  { id: 1, name: 'Alpha', status: 'paid', total: 120, date: '2026-01-10T09:00:00Z', tags: ['vip'], customer: { name: 'Sara' } },
  { id: 2, name: 'beta', status: 'pending', total: 40, date: '2026-02-03T09:00:00Z', tags: [], customer: { name: 'Omar' } },
  { id: 3, name: 'Gamma', status: 'paid', total: 300, date: '2026-02-28T23:00:00Z', tags: ['vip', 'b2b'], customer: { name: 'Lina' } },
  { id: 4, name: 'delta', status: 'refunded', total: null, date: '2026-03-15T09:00:00Z', tags: ['b2b'], customer: { name: 'Sara' } },
];

test('search looks in nested fields, case-insensitive', () => {
  const r = queryRows(rows, { page: 1, pageSize: 10, search: 'sara' }, ['name', 'customer.name']);
  assert.deepEqual(r.data.map((x) => x.id), [1, 4]);
  assert.equal(r.total, 2);
});

test('select, boolean-ish, tag and range filters', () => {
  assert.equal(queryRows(rows, { page: 1, pageSize: 10, filters: { status: 'paid' } }).total, 2);
  assert.equal(queryRows(rows, { page: 1, pageSize: 10, filters: { tags: 'b2b' } }).total, 2);
  assert.equal(queryRows(rows, { page: 1, pageSize: 10, filters: { total: { from: 100, to: 300 } } }).total, 2);
  const feb = queryRows(rows, { page: 1, pageSize: 10, filters: { date: { from: '2026-02-01', to: '2026-02-28' } } });
  assert.deepEqual(feb.data.map((x) => x.id), [2, 3], 'to-date includes the whole day');
});

test('empty filters are ignored', () => {
  assert.equal(queryRows(rows, { page: 1, pageSize: 10, filters: { status: '', total: { from: '', to: '' } } }).total, 4);
});

test('sorting: numbers, strings, nulls last, desc', () => {
  const byTotal = queryRows(rows, { page: 1, pageSize: 10, sort: 'total', order: 'asc' });
  assert.deepEqual(byTotal.data.map((x) => x.id), [2, 1, 3, 4]);
  const byName = queryRows(rows, { page: 1, pageSize: 10, sort: 'name', order: 'desc' });
  assert.deepEqual(byName.data.map((x) => x.name), ['Gamma', 'delta', 'beta', 'Alpha']);
});

test('paging keeps total', () => {
  const p2 = queryRows(rows, { page: 2, pageSize: 3 });
  assert.deepEqual(p2.data.map((x) => x.id), [4]);
  assert.equal(p2.total, 4);
});

test('validation rules', () => {
  assert.deepEqual(validateField({ key: 'e', label: 'E', type: 'email', required: true }, ''), { key: 'required' });
  assert.deepEqual(validateField({ key: 'e', label: 'E', type: 'email' }, 'nope'), { key: 'email' });
  assert.equal(validateField({ key: 'e', label: 'E', type: 'email' }, 'a@b.co'), null);
  assert.deepEqual(validateField({ key: 'n', label: 'N', type: 'money', min: 0 }, -1), { key: 'min', params: { min: 0 } });
  assert.deepEqual(validateField({ key: 'u', label: 'U', type: 'url' }, 'javascript:alert(1)'), { key: 'url' });
  assert.equal(validateField({ key: 'b', label: 'B', type: 'boolean', required: true }, false), null);
  const errs = validateRecord(
    [{ key: 'id', label: 'ID', type: 'text', readOnly: true, required: true }, { key: 'sku', label: 'SKU', type: 'text', pattern: { regex: '^[A-Z]{3}-\\d+$', message: 'Use ABC-123' } }],
    { sku: 'abc' },
  );
  assert.deepEqual(errs, { sku: { key: 'pattern', message: 'Use ABC-123' } });
});

test('permissions', () => {
  const def = { permissions: { delete: ['admin'], edit: ['admin', 'editor'] } };
  assert.equal(can(def, 'delete', 'editor'), false);
  assert.equal(can(def, 'edit', 'editor'), true);
  assert.equal(can(def, 'list', 'viewer'), true, 'unlisted actions are open');
});

test('paths and formatting', () => {
  assert.equal(getPath({ a: { b: 2 } }, 'a.b'), 2);
  assert.equal(getPath({ a: null }, 'a.b'), undefined);
  assert.deepEqual(setPath({}, 'a.b', 1), { a: { b: 1 } });
  assert.equal(formatValue({ key: 'm', label: 'M', type: 'money' }, 1234.5, { locale: 'en-US' }), '$1,234.50');
  assert.equal(formatValue({ key: 'p', label: 'P', type: 'percent' }, 12.5, { locale: 'en-US' }), '12.5%');
  assert.equal(formatValue({ key: 's', label: 'S', type: 'select', options: [{ value: 'a', label: 'Active' }] }, 'a'), 'Active');
  assert.equal(formatValue({ key: 'x', label: 'X', type: 'text' }, null), '');
});

test('memory store: CRUD, persistence, reset', async () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const seed = () => ({ orders: structuredClone(rows) });
  const store = new MemoryStore({ seed, storage, searchFields: { orders: ['name'] } });

  const created = await store.create('orders', { name: 'Epsilon', status: 'pending', total: 10 });
  assert.equal(created.id, 5);
  assert.equal((await store.list('orders', { page: 1, pageSize: 10, search: 'eps' })).total, 1);

  await store.update('orders', 5, { total: 99, id: 777 });
  assert.equal((await store.get('orders', 5)).total, 99, 'id cannot be changed by update');

  await store.remove('orders', 1);
  await store.remove('orders', 2);
  await store.remove('orders', 3);
  assert.equal((await store.list('orders', { page: 1, pageSize: 10 })).total, 2);

  const reopened = new MemoryStore({ seed, storage });
  assert.equal((await reopened.list('orders', { page: 1, pageSize: 10 })).total, 2, 'changes survive a reload');

  reopened.reset();
  assert.equal((await reopened.list('orders', { page: 1, pageSize: 10 })).total, 4);
  await assert.rejects(() => reopened.get('orders', 404), /not found/);

  const returned = await reopened.get('orders', 1);
  returned.name = 'changed';
  assert.equal((await reopened.get('orders', 1)).name, 'Alpha', 'returned rows are copies');
});
