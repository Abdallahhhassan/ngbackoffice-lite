# NgBackoffice Lite

A free Angular admin dashboard with a resource engine. Describe your data once in a TypeScript file and
get the table, the form and the detail page, wired to your API.

![Dashboard](docs/screenshots/dashboard.png)
<!-- Screenshot placeholders: add the images listed in docs/screenshots/README.md -->

| Products list | Edit form | Dark mode |
| --- | --- | --- |
| ![List](docs/screenshots/list.png) | ![Form](docs/screenshots/form.png) | ![Dark mode](docs/screenshots/dark.png) |

## What's inside

- **Resource engine:** one file per data type gives you a list page (search, filters, sorting, paging,
  all kept in the URL), create and edit forms with validation, and a detail page.
- **Your API or none:** a demo provider keeps data in the browser, so it runs with no server. Switch to
  the REST provider when your backend is ready.
- **Roles:** admin, editor and viewer, with routes and buttons that follow the permissions you set.
- **Modern Angular:** Angular 22, standalone components, signals, zoneless. Tailwind CSS 4. No UI
  library, no icon package, fonts self-hosted.
- **Light and dark mode** built on design tokens, plus brand color and table density settings.

## Quick start

```bash
git clone <this repo> my-admin && cd my-admin
nvm use            # Node 22.22+ or 24.15+
npm install
npm start          # http://localhost:4200, sign in with any email
```

`npm test` runs the engine tests, `npm run test:ui` runs the page tests in a simulated browser, and
`npm run build` makes a production build.

## Add a resource

```ts
// src/app/resources/suppliers.resource.ts
import { defineResource } from '../engine/core';

export const suppliers = defineResource({
  name: 'suppliers',
  label: 'Suppliers',
  singular: 'Supplier',
  icon: 'box',
  titleField: 'name',
  fields: [
    { key: 'id', label: 'ID', type: 'number', readOnly: true },
    { key: 'name', label: 'Name', type: 'text', required: true },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'rating', label: 'Rating', type: 'number', min: 1, max: 5 },
    { key: 'active', label: 'Active', type: 'boolean', defaultValue: true },
  ],
  list: {
    columns: [{ field: 'name', sortable: true }, { field: 'email' }, { field: 'rating', sortable: true }, { field: 'active' }],
    filters: [{ field: 'active', kind: 'boolean' }],
    search: ['name', 'email'],
  },
});
```

Add it to `RESOURCE_LIST` in `src/app/resources/index.ts`. Now `/suppliers`, `/suppliers/new`,
`/suppliers/:id` and `/suppliers/:id/edit` all work.

## Connect your API

In `src/app/app.config.ts`, swap the demo provider for the REST provider:

```ts
providers: { default: () => new RestProvider({ baseUrl: '/api' }) }
```

It reads the common list shapes (`[...]`, `{ data, total }`, `{ items, total }`, `X-Total-Count`) and puts
400/422 validation errors on the right form fields. See `docs/data-providers.md`.

## Docs

| Doc | What it covers |
| --- | --- |
| `docs/getting-started.md` | Install, project layout, the first changes most people make |
| `docs/resources.md` | Every resource and field option |
| `docs/data-providers.md` | REST provider options, writing your own provider |
| `docs/auth.md` | Replacing demo sign-in with your backend |
| `docs/theming.md` | Colors, dark mode, fonts, density, logo |
| `docs/deploy-free.md` | Free hosting on Cloudflare Pages |

## Get NgBackoffice Pro

Lite is the core of NgBackoffice. **[NgBackoffice Pro](https://abdallahhhassan.gumroad.com/l/ngbackoffice)**
($49, one-time) is the full kit, for when you want to ship a real admin faster:

| | Lite | Pro |
| --- | :---: | :---: |
| Resource engine: list, form, detail, permissions | ✓ | ✓ |
| Demo provider and REST provider | ✓ | ✓ |
| Light and dark mode | ✓ | ✓ |
| OpenAPI generator: resources written from your API spec | | ✓ |
| Bulk actions and bulk delete | | ✓ |
| CSV export | | ✓ |
| Saved views and column picker | | ✓ |
| Related records on detail pages (a customer's orders) | | ✓ |
| Full Arabic translation with right-to-left layout | | ✓ |
| Dashboard with charts, order board (drag and drop) and calendar | | ✓ |
| Command palette (Ctrl/⌘ + K) | | ✓ |
| Register and forgot password pages | | ✓ |
| Five sample resources (products, customers, orders, invoices, users) | | ✓ |
| Claude Code skills and AGENTS.md, Cursor and Copilot rules | | ✓ |
| Ready to be the admin for the NgTeams SaaS starter | | ✓ |
| Updates through the next Angular major | | ✓ |

**[Get NgBackoffice Pro on Gumroad →](https://abdallahhhassan.gumroad.com/l/ngbackoffice)**

**Launch offer:** 20% off for the first 10 orders with code `LAUNCH20`
([open Pro with the discount applied](https://abdallahhhassan.gumroad.com/l/ngbackoffice/LAUNCH20)).

## License

Lite is MIT licensed (see `LICENSE`): use it in personal and commercial projects, change it, ship it.
NgBackoffice Pro comes with its own license.

Found a bug? Open an issue.
