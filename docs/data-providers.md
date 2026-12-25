# Data providers

A data provider is the bridge between the engine and your backend. It has five methods:

```ts
interface DataProvider {
  list(resource, { page, pageSize, sort, order, search, filters }): Promise<{ data, total }>;
  get(resource, id); create(resource, data); update(resource, id, data); remove(resource, id);
}
```

Register providers in `app.config.ts`:

```ts
import { RestProvider } from './engine/providers/rest.provider';

provideBackoffice({
  resources: RESOURCE_LIST,
  providers: {
    default: () => new RestProvider({ baseUrl: '/api' }),
    // A resource can use another one with `provider: 'billing'`.
    billing: () => new RestProvider({ baseUrl: 'https://billing.example.com/v1' }),
  },
})
```

Functions run in Angular's injection context, so providers can use `inject()`, and HttpClient interceptors
(auth tokens) apply.

## RestProvider options

| Option | Default | Notes |
| --- | --- | --- |
| `baseUrl` | (required) | `/api` with a dev proxy is simplest (no CORS). |
| `query` | `'server'` | `'client'` fetches the whole list and pages/filters in the browser. Fine up to a few thousand rows. |
| `params` | `page`, `pageSize`, `sort`, `order`, `q` | Rename query params: `{ pageSize: 'limit', search: 'search' }`. |
| `filterParams(field, value)` | `status=paid`, `total_gte=10&total_lte=50`, `name_like=ab` | Return the params for one filter. |
| `parseList(body, headers)` | array, `{data,total}`, `{items,total}`, `{results,count}`, `X-Total-Count` | Return `{ data, total }`. |
| `parseErrors(body)` | `{errors:{field:msg}}`, `{errors:[{field,message}]}`, Zod `{issues:[{path,message}]}` | Field errors show under the right inputs. |
| `resources[name].path` | the resource name | String or function (for `/orgs/${orgId}/projects`). |
| `resources[name].idField` | `id` | e.g. `_id`, `userId`. |
| `resources[name].updateMethod` | `PATCH` | or `PUT`. |
| `resources[name].query` | (inherits) | Per-resource `client`/`server`. |

Examples:

```ts
// Laravel: ?page=2&per_page=25, { data, meta: { total } }
new RestProvider({ baseUrl: '/api', params: { pageSize: 'per_page' } })

// Spring Data: ?page=0&size=25&sort=name,asc → { content, totalElements }
new RestProvider({
  baseUrl: '/api',
  params: { pageSize: 'size' },
  parseList: (b: any) => ({ data: b.content, total: b.totalElements }),
})
```

Spring pages start at 0; if yours do, write a small provider (below) that subtracts 1.

## Writing your own provider

Copy `engine/providers/rest.provider.ts`, or implement `DataProvider` from scratch for GraphQL, Firebase,
Supabase and so on. Throw `ValidationFailed(message, { field: 'error' })` from `create`/`update` to show
errors on fields. Throw an error with `status: 404` from `get` to show the "doesn't exist" page.

## Dev proxy

Create `proxy.conf.json` and run `ng serve --proxy-config proxy.conf.json`:

```json
{ "/api": { "target": "http://localhost:3000", "secure": false } }
```

