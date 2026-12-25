# Resources

A resource describes one data type. The engine builds four routes from it:
`/:name` (list), `/:name/new`, `/:name/:id` (detail) and `/:name/:id/edit`.

```ts
import { defineResource } from '../engine/core';
export const orders = defineResource({ ... });
```

## Resource options

| Option | Type | Notes |
| --- | --- | --- |
| `name` | string | URL segment and the key the data provider gets (`orders` → `GET /api/orders`). |
| `label`, `singular` | string | Shown in the sidebar, page titles and messages. |
| `icon` | string | Name from `widgets/icon.component.ts`. |
| `group` | string | Sidebar heading. |
| `titleField` | string | Field that names a record (detail page title, relation pickers). |
| `fields` | FieldDef[] | See below. |
| `list` | object | Columns, filters, search, default sort, page size. |
| `permissions` | `{ list?, show?, create?, edit?, delete?: Role[] }` | Unlisted actions are open to all roles. |
| `currency` | string | Default currency for this resource's money fields. |
| `provider` | string | Named data provider, if not the default. |

## Field options

| Option | Notes |
| --- | --- |
| `key` | Property name. Dots reach nested values: `address.city`. |
| `label` | English label. |
| `type` | `text`, `textarea`, `email`, `url`, `number`, `money`, `percent`, `date`, `datetime`, `boolean`, `select`, `tags`, `relation`, `image`. |
| `required`, `min`, `max`, `minLength`, `maxLength` | Checked in the form before saving. |
| `pattern` | `{ regex, message }`. |
| `options` | For `select`: `{ value, label, tone? }`. Tones: `neutral`, `brand`, `success`, `warning`, `danger`, `info`. |
| `relation` | `{ resource, labelField, display? }`. Stores the other record's id. `display` reads a label the API already embeds (`'customer.name'`). |
| `currency` | For `money`. |
| `readOnly` | Shown, never sent (ids, server timestamps). |
| `hideInForm`, `hideInShow` | Hide in the form or the detail page. |
| `defaultValue` | For new records. |
| `width` | `'half'` (default) or `'full'` in the form grid. |
| `help`, `placeholder` | Form hints. |

## List options

```ts
list: {
  columns: [{ field: 'number', sortable: true, link: true }, { field: 'total', sortable: true, align: 'end', hidden: false }],
  filters: [{ field: 'status', kind: 'select' }, { field: 'date', kind: 'dateRange' }],
  search: ['number', 'notes'],
  defaultSort: { field: 'date', order: 'desc' },
  pageSize: 25,
}
```

Filter kinds: `select` (uses the field's options), `boolean`, `text` (contains), `dateRange`, `numberRange`.
Columns marked `hidden` are left out of the table.

The list's state lives in the URL (`?q=…&sort=total&order=desc&f.status=paid`), so a filtered list can be
bookmarked and shared.

## Roles

The demo has three roles: `admin`, `editor`, `viewer`. The UI hides what a role can't do and blocks the
routes. **Your API must enforce the same rules**: anything in the browser can be bypassed.
