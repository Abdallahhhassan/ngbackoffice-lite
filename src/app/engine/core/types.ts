/**
 * NgBackoffice resource engine: the types you write resources with.
 *
 * This folder (engine/core) has no Angular imports on purpose. It can be tested with
 * plain `tsc` + `node --test`, and reused in a Node script or another framework.
 */

/** A record as the engine sees it. Every resource needs a unique `id`. */
export type Row = { id: string | number } & Record<string, unknown>;

export type FieldType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'url'
  | 'number'
  | 'money'
  | 'percent'
  | 'date'
  | 'datetime'
  | 'boolean'
  | 'select'
  | 'tags'
  | 'relation'
  | 'image';

export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

export interface SelectOption {
  value: string;
  label: string;
  /** Colors the badge shown in tables and detail pages. */
  tone?: Tone;
}

export interface FieldDef {
  /** Property name on the record. Dots reach into nested objects: `customer.name`. */
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Shown under the input in forms. */
  help?: string;
  placeholder?: string;
  /** For select fields. */
  options?: SelectOption[];
  /**
   * For relation fields: the record stores the other record's id. `labelField` is shown
   * in pickers and tables. If your API already embeds the label on the row
   * (`customer: { name }`), set `display: 'customer.name'` to skip the extra lookups.
   */
  relation?: { resource: string; labelField: string; display?: string };
  /** For money fields. Defaults to the resource's currency, then USD. */
  currency?: string;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  /** Regex the value must match, with the message to show when it doesn't. */
  pattern?: { regex: string; message: string };
  /** Never sent in forms (ids, timestamps the server sets). */
  readOnly?: boolean;
  /** Left out of the create/edit form but still shown in tables and detail pages. */
  hideInForm?: boolean;
  /** Left out of the detail page. */
  hideInShow?: boolean;
  /** Default value for new records. */
  defaultValue?: unknown;
  /** Form layout: 'full' spans both columns. Defaults to 'half', or 'full' for textarea. */
  width?: 'half' | 'full';
}

export interface ColumnDef {
  /** Field key to show. */
  field: string;
  sortable?: boolean;
  /** Left out of the table. (NgBackoffice Pro adds a Columns menu so users can switch it on.) */
  hidden?: boolean;
  align?: 'start' | 'end' | 'center';
  /** Makes this column link to the detail page. Defaults to the first column. */
  link?: boolean;
}

export type FilterKind = 'select' | 'boolean' | 'dateRange' | 'numberRange' | 'text';

export interface FilterDef {
  field: string;
  kind: FilterKind;
  /** Defaults to the field's label. */
  label?: string;
}

export type Role = 'admin' | 'editor' | 'viewer';
export type Action = 'list' | 'show' | 'create' | 'edit' | 'delete';

export interface ResourceDef<T extends Row = Row> {
  /** URL segment and provider key: `orders` → /orders, GET /api/orders. */
  name: string;
  label: string;
  /** Singular, used in "New order", "Order saved". */
  singular: string;
  /** Icon name from widgets/icon.component.ts. */
  icon?: string;
  /** Sidebar group heading. */
  group?: string;
  fields: FieldDef[];
  list: {
    columns: ColumnDef[];
    filters?: FilterDef[];
    /** Fields the search box looks in. */
    search?: string[];
    defaultSort?: { field: string; order: 'asc' | 'desc' };
    pageSize?: number;
  };
  /** Field used as the record's title on detail pages and in relation pickers. */
  titleField: string;
  currency?: string;
  /** Which roles may do what. Anything left out is allowed for every role. */
  permissions?: Partial<Record<Action, Role[]>>;
  /** Data provider name, if this resource doesn't use the default one. */
  provider?: string;
  /** Type-only marker so ResourceDef<Order> keeps its row type. */
  readonly __row?: T;
}

export interface ListParams {
  page: number;
  pageSize: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
  /** Field → value. Ranges use `{ from, to }`. */
  filters?: Record<string, FilterValue>;
}

export type FilterValue = string | boolean | { from?: string | number; to?: string | number };

export interface ListResult<T extends Row = Row> {
  data: T[];
  total: number;
}

/**
 * Everything the engine needs from a backend. Implement these five calls and every
 * resource page works with your API. See providers/rest.provider.ts for a template.
 */
export interface DataProvider {
  list<T extends Row>(resource: string, params: ListParams): Promise<ListResult<T>>;
  get<T extends Row>(resource: string, id: Row['id']): Promise<T>;
  create<T extends Row>(resource: string, data: Partial<T>): Promise<T>;
  update<T extends Row>(resource: string, id: Row['id'], data: Partial<T>): Promise<T>;
  remove(resource: string, id: Row['id']): Promise<void>;
}

/** Thrown by providers when the server rejects a form, so errors land on the right fields. */
export class ValidationFailed extends Error {
  constructor(
    message: string,
    readonly fieldErrors: Record<string, string>,
  ) {
    super(message);
    this.name = 'ValidationFailed';
  }
}

/** Identity helper that gives you type checking and autocomplete when writing a resource. */
export function defineResource<T extends Row = Row>(def: ResourceDef<T>): ResourceDef<T> {
  return def;
}
