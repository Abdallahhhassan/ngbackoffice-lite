import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { I18n } from '../../core/i18n/i18n.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../widgets/icon.component';
import {
  can,
  isEmptyFilter,
  type ColumnDef,
  type FilterDef,
  type FilterValue,
  type ListParams,
  type Row,
} from '../core';
import { ResourceRegistry } from '../backoffice';
import { FieldValueComponent } from './field-value.component';
import { fieldOf, isNumeric, messageOf } from './helpers';
import { RelationLabels } from './relation-labels.service';

const PAGE_SIZES = [10, 25, 50, 100];

/**
 * The list page for any resource: search, filters, sorting and paging. State lives in the URL,
 * so a filtered view can be bookmarked or shared, and the back button works.
 * (NgBackoffice Pro adds bulk actions, CSV export, saved views and a column picker.)
 */
@Component({
  selector: 'nb-resource-list',
  imports: [RouterLink, IconComponent, FieldValueComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKey($event)', '(document:click)': 'menu.set(null)' },
  template: `
    @let d = def();
    <!-- Header -->
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="page-title">{{ i18n.text(d.label) }}</h1>
        <p class="mt-1 text-sm text-muted">
          @if (total() !== null) {
            {{ i18n.number(total()!) }} {{ plural() }}
          } @else {
            &nbsp;
          }
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        @if (allowed('create')) {
          <a class="btn-primary" [routerLink]="['/', d.name, 'new']">
            <nb-icon name="plus" [size]="16" />{{ i18n.t('common.new', { name: singular() }) }}
          </a>
        }
      </div>
    </div>

    <div class="card">
      <!-- Toolbar -->
      <div class="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <div class="relative min-w-52 flex-1">
          <nb-icon name="search" class="pointer-events-none absolute start-3 top-2.5 text-muted" [size]="16" />
          <input
            id="nb-list-search"
            type="search"
            class="input ps-9"
            [placeholder]="i18n.t('list.searchPlaceholder', { name: plural() })"
            [attr.aria-label]="i18n.t('common.search')"
            [value]="params().search ?? ''"
            (input)="onSearch($any($event.target).value)"
          />
        </div>

        @if (d.list.filters?.length) {
          <div class="relative" (click)="$event.stopPropagation()">
            <button class="btn-secondary" [attr.aria-expanded]="menu() === 'filters'" (click)="toggleMenu('filters')">
              <nb-icon name="filter" [size]="16" />{{ i18n.t('list.filters') }}
              @if (activeFilterCount()) {
                <span class="badge bg-brand text-white dark:text-surface">{{ activeFilterCount() }}</span>
              }
            </button>
            @if (menu() === 'filters') {
              <div class="menu end-0 w-72 space-y-3 p-3">
                @for (fd of d.list.filters; track fd.field) {
                  @let fld = field(fd.field);
                  <div>
                    <label class="label text-xs" [for]="'flt-' + fd.field">{{ i18n.text(fd.label ?? fld.label) }}</label>
                    @switch (fd.kind) {
                      @case ('select') {
                        <select class="input" [id]="'flt-' + fd.field" (change)="setFilter(fd.field, $any($event.target).value)">
                          <option value="">{{ i18n.t('common.all') }}</option>
                          @for (o of fld.options ?? []; track o.value) {
                            <option [value]="o.value" [selected]="filterValue(fd) === o.value">{{ i18n.text(o.label) }}</option>
                          }
                        </select>
                      }
                      @case ('boolean') {
                        <select class="input" [id]="'flt-' + fd.field" (change)="setBoolFilter(fd.field, $any($event.target).value)">
                          <option value="">{{ i18n.t('common.any') }}</option>
                          <option value="true" [selected]="filterValue(fd) === true">{{ i18n.t('common.yes') }}</option>
                          <option value="false" [selected]="filterValue(fd) === false">{{ i18n.t('common.no') }}</option>
                        </select>
                      }
                      @case ('text') {
                        <input class="input" [id]="'flt-' + fd.field" [value]="textFilter(fd)" (change)="setFilter(fd.field, $any($event.target).value ? '~' + $any($event.target).value : '')" />
                      }
                      @default {
                        <div class="flex items-center gap-2">
                          <input
                            class="input"
                            [id]="'flt-' + fd.field"
                            [type]="fd.kind === 'dateRange' ? 'date' : 'number'"
                            [attr.aria-label]="i18n.t('common.from')"
                            [placeholder]="i18n.t('common.from')"
                            [value]="rangePart(fd, 'from')"
                            (change)="setRange(fd, 'from', $any($event.target).value)"
                          />
                          <span class="text-muted">–</span>
                          <input
                            class="input"
                            [type]="fd.kind === 'dateRange' ? 'date' : 'number'"
                            [attr.aria-label]="i18n.t('common.to')"
                            [placeholder]="i18n.t('common.to')"
                            [value]="rangePart(fd, 'to')"
                            (change)="setRange(fd, 'to', $any($event.target).value)"
                          />
                        </div>
                      }
                    }
                  </div>
                }
                @if (activeFilterCount()) {
                  <button class="btn-ghost w-full" (click)="clearFilters()">{{ i18n.t('list.clearFilters') }}</button>
                }
              </div>
            }
          </div>
        }

      </div>

      <!-- Active filter chips -->
      @if (activeFilterCount()) {
        <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
          @for (chip of chips(); track chip.field) {
            <span class="badge bg-brand-soft py-1 text-brand">
              {{ chip.label }}: {{ chip.value }}
              <button class="rounded-full hover:bg-brand/10" [attr.aria-label]="i18n.t('common.clear') + ' ' + chip.label" (click)="removeFilter(chip.field)">
                <nb-icon name="x" [size]="12" />
              </button>
            </span>
          }
          <button class="text-xs font-medium text-muted hover:text-fg" (click)="clearFilters()">{{ i18n.t('list.clearFilters') }}</button>
        </div>
      }


      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-sm" [attr.aria-busy]="loading()" [attr.aria-label]="i18n.text(d.label)">
          <thead class="border-b border-line text-xs uppercase tracking-wide text-muted">
            <tr>
              @for (c of visibleColumns(); track c.field) {
                <th
                  class="px-3 py-3 font-medium whitespace-nowrap"
                  [class.text-end]="align(c) === 'end'"
                  [class.text-center]="align(c) === 'center'"
                  [class.text-start]="align(c) === 'start'"
                  [attr.aria-sort]="ariaSort(c)"
                >
                  @if (c.sortable) {
                    <button class="inline-flex items-center gap-1 uppercase hover:text-fg" (click)="sortBy(c.field)" [attr.aria-label]="i18n.t('list.sortBy', { field: i18n.text(field(c.field).label) })">
                      {{ i18n.text(field(c.field).label) }}
                      @if (params().sort === c.field) {
                        <nb-icon [name]="params().order === 'desc' ? 'arrow-down' : 'arrow-up'" [size]="13" />
                      } @else {
                        <nb-icon name="sort" [size]="13" class="opacity-40" />
                      }
                    </button>
                  } @else {
                    {{ i18n.text(field(c.field).label) }}
                  }
                </th>
              }
              <th class="w-12 px-3 py-3"><span class="sr-only">{{ i18n.t('list.actions') }}</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            @if (loading() && !rows().length) {
              @for (i of skeletonRows(); track i) {
                <tr>
                  @for (c of visibleColumns(); track c.field) {
                    <td class="px-3 py-[var(--row-py)]"><div class="skeleton h-4 w-3/4"></div></td>
                  }
                  <td></td>
                </tr>
              }
            } @else if (error()) {
              <tr>
                <td [attr.colspan]="colspan()" class="px-3 py-16 text-center">
                  <nb-icon name="alert" class="mx-auto mb-3 text-danger" [size]="28" />
                  <p class="font-medium">{{ i18n.t('list.loadFailed', { name: plural() }) }}</p>
                  <p class="mt-1 text-muted">{{ error() }}</p>
                  <button class="btn-secondary mt-4" (click)="reload()">{{ i18n.t('common.retry') }}</button>
                </td>
              </tr>
            } @else {
              @for (row of rows(); track row.id) {
                <tr
                  class="cursor-pointer transition hover:bg-surface focus-visible:bg-surface focus-visible:outline-none"
                  [class.opacity-60]="loading()"
                  tabindex="0"
                  (click)="open(row)"
                  (keydown.enter)="open(row)"
                >
                  @for (c of visibleColumns(); track c.field; let first = $first) {
                    <td
                      class="max-w-xs px-3 py-[var(--row-py)]"
                      [class.text-end]="align(c) === 'end'"
                      [class.text-center]="align(c) === 'center'"
                      [class.font-medium]="c.link ?? first"
                    >
                      <nb-field-value [field]="field(c.field)" [row]="row" [currency]="d.currency" [compact]="true" />
                    </td>
                  }
                  <td class="px-2 py-[var(--row-py)] text-end" (click)="$event.stopPropagation()">
                    <div class="relative inline-block">
                      <button class="btn-icon size-8" [attr.aria-label]="i18n.t('list.actions')" [attr.aria-expanded]="menu() === 'row-' + row.id" (click)="toggleMenu('row-' + row.id, $event)">
                        <nb-icon name="more" [size]="16" />
                      </button>
                      @if (menu() === 'row-' + row.id) {
                        <div class="menu end-0 min-w-36 text-start">
                          <a class="menu-item" [routerLink]="['/', d.name, row.id]"><nb-icon name="eye" [size]="15" />{{ i18n.t('show.details') }}</a>
                          @if (allowed('edit')) {
                            <a class="menu-item" [routerLink]="['/', d.name, row.id, 'edit']"><nb-icon name="edit" [size]="15" />{{ i18n.t('common.edit') }}</a>
                          }
                          @if (allowed('delete')) {
                            <button class="menu-item text-danger" (click)="deleteOne(row)"><nb-icon name="trash" [size]="15" />{{ i18n.t('common.delete') }}</button>
                          }
                        </div>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td [attr.colspan]="colspan()" class="px-3 py-16 text-center">
                    @if (activeFilterCount() || params().search) {
                      <p class="font-medium">{{ i18n.t('list.emptyFiltered') }}</p>
                      <button class="btn-secondary mt-4" (click)="clearFilters(true)">{{ i18n.t('list.clearFilters') }}</button>
                    } @else {
                      <nb-icon [name]="d.icon ?? 'box'" class="mx-auto mb-3 text-muted" [size]="28" />
                      <p class="font-medium">{{ i18n.t('list.empty', { name: plural() }) }}</p>
                      @if (allowed('create')) {
                        <a class="btn-primary mt-4" [routerLink]="['/', d.name, 'new']">{{ i18n.t('common.new', { name: singular() }) }}</a>
                      }
                    }
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      @if (total()) {
        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3 py-2.5 text-sm text-muted">
          <label class="flex items-center gap-2">
            {{ i18n.t('list.rows') }}
            <select class="input w-auto py-1" (change)="setPageSize($any($event.target).value)">
              @for (s of pageSizes; track s) {
                <option [value]="s" [selected]="s === params().pageSize">{{ s }}</option>
              }
            </select>
          </label>
          <div class="flex items-center gap-2">
            <span class="tabular-nums">{{ i18n.t('list.range', { from: i18n.number(rangeFrom()), to: i18n.number(rangeTo()), total: i18n.number(total()!) }) }}</span>
            <button class="btn-icon size-8" [disabled]="params().page <= 1" [attr.aria-label]="i18n.t('list.prev')" (click)="goPage(params().page - 1)">
              <nb-icon name="chevron-left" [size]="16" [flip]="true" />
            </button>
            <button class="btn-icon size-8" [disabled]="rangeTo() >= total()!" [attr.aria-label]="i18n.t('list.next')" (click)="goPage(params().page + 1)">
              <nb-icon name="chevron-right" [size]="16" [flip]="true" />
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ResourceListComponent {
  /** From the route (`/:resource`). */
  readonly resource = input.required<string>();

  protected readonly i18n = inject(I18n);
  private readonly registry = inject(ResourceRegistry);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly relations = inject(RelationLabels);

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly def = computed(() => this.registry.require(this.resource()));
  protected readonly singular = computed(() => this.lower(this.i18n.text(this.def().singular)));
  protected readonly plural = computed(() => this.lower(this.i18n.text(this.def().label)));

  /** Query params as list params. The URL is the single source of truth. */
  private readonly query = signal<Record<string, string>>({});
  protected readonly params = computed<ListParams>(() => this.parse(this.query()));

  protected readonly rows = signal<Row[]>([]);
  protected readonly total = signal<number | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly menu = signal<string | null>(null);
  private readonly reloadTick = signal(0);
  private requestId = 0;


  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((m) => {
      const q: Record<string, string> = {};
      for (const k of m.keys) q[k] = m.get(k) ?? '';
      this.query.set(q);
    });

    // A new resource starts clean.
    effect(() => {
      this.resource();
      untracked(() => {
        this.rows.set([]);
        this.total.set(null);
        this.menu.set(null);
      });
    });

    // Load whenever the resource, params or reload tick change.
    effect(() => {
      const def = this.def();
      const params = this.params();
      this.reloadTick();
      untracked(() => void this.load(def.name, params));
    });
  }

  private async load(resource: string, params: ListParams) {
    const id = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await this.registry.provider(resource).list(resource, params);
      if (id !== this.requestId) return; // a newer request already started
      // If the page went past the end (after a delete), step back.
      if (!res.data.length && res.total > 0 && params.page > 1) {
        this.goPage(Math.ceil(res.total / params.pageSize));
        return;
      }
      this.rows.set(res.data);
      this.total.set(res.total);
    } catch (err) {
      if (id !== this.requestId) return;
      this.error.set(messageOf(err, this.i18n.t('common.error')));
    } finally {
      if (id === this.requestId) this.loading.set(false);
    }
  }

  protected reload() {
    this.reloadTick.update((n) => n + 1);
  }

  // ---------- URL state ----------

  private parse(q: Record<string, string>): ListParams {
    const def = this.def();
    const filters: Record<string, FilterValue> = {};
    for (const fd of def.list.filters ?? []) {
      const raw = q[`f.${fd.field}`];
      if (raw === undefined || raw === '') continue;
      if (fd.kind === 'boolean') filters[fd.field] = raw === 'true';
      else if (fd.kind === 'dateRange' || fd.kind === 'numberRange') {
        const [from, to] = raw.split('..');
        const num = fd.kind === 'numberRange';
        filters[fd.field] = {
          from: from ? (num ? Number(from) : from) : undefined,
          to: to ? (num ? Number(to) : to) : undefined,
        };
      } else filters[fd.field] = raw;
    }
    // Any other `f.<field>` param is an exact match, e.g. `?f.customerId=12` from a detail page.
    for (const [k, raw] of Object.entries(q)) {
      const key = k.slice(2);
      if (!k.startsWith('f.') || key in filters || !raw) continue;
      if (def.fields.some((f) => f.key === key)) filters[key] = raw;
    }
    const pageSize = Number(q['size']) || def.list.pageSize || 25;
    return {
      page: Math.max(1, Number(q['page']) || 1),
      pageSize: Math.min(100, pageSize),
      sort: q['sort'] ?? def.list.defaultSort?.field,
      order: (q['order'] as 'asc' | 'desc') ?? def.list.defaultSort?.order ?? 'asc',
      search: q['q'] || undefined,
      filters,
    };
  }

  private navigate(patch: Record<string, string | null>, resetPage = true) {
    const next: Record<string, string | null> = { ...this.query(), ...patch };
    if (resetPage && !('page' in patch)) next['page'] = null;
    for (const k of Object.keys(next)) if (next[k] === '' || next[k] === null) delete next[k];
    void this.router.navigate([], { relativeTo: this.route, queryParams: next, replaceUrl: true });
  }

  private searchTimer?: ReturnType<typeof setTimeout>;
  protected onSearch(value: string) {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.navigate({ q: value.trim() || null }), 250);
  }

  protected sortBy(field: string) {
    const p = this.params();
    const order = p.sort === field && p.order === 'asc' ? 'desc' : 'asc';
    this.navigate({ sort: field, order });
  }

  protected goPage(page: number) {
    this.navigate({ page: page > 1 ? String(page) : null }, false);
  }

  protected setPageSize(value: number | string) {
    const size = Number(value) || 25;
    this.navigate({ size: String(size) });
  }

  // ---------- Filters ----------

  protected readonly activeFilterCount = computed(
    () => Object.values(this.params().filters ?? {}).filter((v) => !isEmptyFilter(v)).length,
  );

  protected readonly chips = computed(() => {
    const def = this.def();
    return Object.entries(this.params().filters ?? {})
      .filter(([, v]) => !isEmptyFilter(v))
      .map(([key, v]) => {
        const fd = def.list.filters?.find((x) => x.field === key);
        const f = fieldOf(def, key);
        let value: string;
        if (typeof v === 'boolean') value = this.i18n.t(v ? 'common.yes' : 'common.no');
        else if (typeof v === 'string' && f.type === 'relation' && f.relation) {
          value = this.relations.label(f.relation.resource, f.relation.labelField, v) ?? '…';
        } else if (typeof v === 'string') {
          value = v.startsWith('~') ? v.slice(1) : this.i18n.text(f.options?.find((o) => o.value === v)?.label ?? v);
        } else {
          const fmt = (x: string | number | undefined) =>
            x === undefined ? '…' : fd?.kind === 'dateRange' ? this.i18n.date(String(x)) : this.i18n.number(Number(x));
          value = `${fmt(v.from)} – ${fmt(v.to)}`;
        }
        return { field: key, label: this.i18n.text(fd?.label ?? f.label), value };
      });
  });

  protected filterValue(fd: FilterDef) {
    return this.params().filters?.[fd.field];
  }
  protected textFilter(fd: FilterDef): string {
    const v = this.filterValue(fd);
    return typeof v === 'string' ? v.replace(/^~/, '') : '';
  }
  protected rangePart(fd: FilterDef, part: 'from' | 'to'): string {
    const v = this.filterValue(fd);
    return v && typeof v === 'object' && v[part] !== undefined ? String(v[part]) : '';
  }

  protected setFilter(field: string, value: string) {
    this.navigate({ [`f.${field}`]: value || null });
  }
  protected setBoolFilter(field: string, value: string) {
    this.navigate({ [`f.${field}`]: value || null });
  }
  protected setRange(fd: FilterDef, part: 'from' | 'to', value: string) {
    const from = part === 'from' ? value : this.rangePart(fd, 'from');
    const to = part === 'to' ? value : this.rangePart(fd, 'to');
    this.navigate({ [`f.${fd.field}`]: from || to ? `${from}..${to}` : null });
  }
  protected removeFilter(field: string) {
    this.navigate({ [`f.${field}`]: null });
  }
  protected clearFilters(alsoSearch = false) {
    const patch: Record<string, null> = {};
    for (const k of Object.keys(this.query())) if (k.startsWith('f.')) patch[k] = null;
    if (alsoSearch) patch['q'] = null;
    this.navigate(patch);
    this.menu.set(null);
  }

  // ---------- Columns ----------

  protected readonly visibleColumns = computed(() => this.def().list.columns.filter((c) => !c.hidden));
  protected field(key: string) {
    return fieldOf(this.def(), key);
  }
  protected align(c: ColumnDef): 'start' | 'end' | 'center' {
    return c.align ?? (isNumeric(this.field(c.field)) ? 'end' : 'start');
  }
  protected ariaSort(c: ColumnDef) {
    if (!c.sortable) return null;
    const p = this.params();
    return p.sort === c.field ? (p.order === 'desc' ? 'descending' : 'ascending') : 'none';
  }
  protected readonly colspan = computed(() => this.visibleColumns().length + 1);
  protected readonly skeletonRows = computed(() => Array.from({ length: Math.min(8, this.params().pageSize) }, (_, i) => i));

  // ---------- Row actions ----------

  protected allowed(action: 'create' | 'edit' | 'delete') {
    return can(this.def(), action, this.auth.role());
  }
  protected async deleteOne(row: Row) {
    this.menu.set(null);
    const ok = await this.confirm.ask({
      title: this.i18n.t('show.confirmDelete', { name: this.singular() }),
      message: this.i18n.t('list.cantUndo'),
      confirmLabel: this.i18n.t('common.delete'),
    });
    if (!ok) return;
    try {
      await this.registry.provider(this.def()).remove(this.def().name, row.id);
      this.toast.success(this.i18n.t('show.deleted', { name: this.i18n.text(this.def().singular) }));
      this.reload();
    } catch (err) {
      this.toast.error(messageOf(err, this.i18n.t('common.error')));
    }
  }

  // ---------- Misc ----------

  protected readonly rangeFrom = computed(() => (this.params().page - 1) * this.params().pageSize + 1);
  protected readonly rangeTo = computed(() =>
    Math.min(this.total() ?? 0, this.params().page * this.params().pageSize),
  );

  protected open(row: Row) {
    void this.router.navigate(['/', this.def().name, row.id]);
  }

  protected toggleMenu(name: string, e?: Event) {
    e?.stopPropagation();
    this.menu.update((m) => (m === name ? null : name));
  }

  /** "/" focuses search, Escape closes menus. */
  protected onKey(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
    if (e.key === '/' && !typing) {
      e.preventDefault();
      document.getElementById('nb-list-search')?.focus();
    } else if (e.key === 'Escape') {
      this.menu.set(null);
    }
  }

  private lower(s: string) {
    return this.i18n.locale() === 'en' ? s.toLowerCase() : s;
  }
}
