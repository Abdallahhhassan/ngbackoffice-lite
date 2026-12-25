import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { IconComponent } from '../../widgets/icon.component';
import { getPath, type FieldDef, type Row } from '../core';
import { ResourceRegistry } from '../backoffice';
import { RelationLabels } from './relation-labels.service';

let nextId = 0;

/** The form control for one field. Two-way bind its value: `<nb-field-input [field]="f" [(value)]="..." />`. */
@Component({
  selector: 'nb-field-input',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let f = field();
    @if (f.type !== 'boolean') {
      <label class="label" [for]="id">
        {{ i18n.text(f.label) }}
        @if (f.required) {
          <span class="text-danger" aria-hidden="true">*</span>
        }
      </label>
    }

    @switch (f.type) {
      @case ('textarea') {
        <textarea
          class="input min-h-28"
          [id]="id"
          [value]="str()"
          [attr.placeholder]="f.placeholder ?? null"
          [attr.aria-invalid]="error() ? true : null"
          [attr.aria-describedby]="describedBy()"
          [attr.maxlength]="f.maxLength ?? null"
          (input)="value.set(asText($event))"
          (blur)="touched.emit()"
        ></textarea>
      }
      @case ('select') {
        <select
          class="input"
          [id]="id"
          [attr.aria-invalid]="error() ? true : null"
          [attr.aria-describedby]="describedBy()"
          (change)="value.set(asText($event) || null)"
          (blur)="touched.emit()"
        >
          <option value="" [selected]="!value()">{{ i18n.t('form.pick') }}</option>
          @for (o of f.options ?? []; track o.value) {
            <option [value]="o.value" [selected]="o.value === value()">{{ i18n.text(o.label) }}</option>
          }
        </select>
      }
      @case ('boolean') {
        <div class="flex items-center gap-3 pt-7">
          <button
            type="button"
            role="switch"
            [id]="id"
            [attr.aria-checked]="!!value()"
            [attr.aria-describedby]="describedBy()"
            class="relative inline-flex h-6 w-11 shrink-0 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            [class.bg-brand]="!!value()"
            [class.bg-line]="!value()"
            (click)="value.set(!value())"
          >
            <span
              class="absolute top-0.5 size-5 rounded-full bg-white shadow transition-all"
              [style.inset-inline-start.px]="value() ? 22 : 2"
            ></span>
          </button>
          <label class="text-sm font-medium" [for]="id">{{ i18n.text(f.label) }}</label>
        </div>
      }
      @case ('tags') {
        <div
          class="input flex min-h-10 flex-wrap items-center gap-1.5 py-1.5"
          [attr.aria-invalid]="error() ? true : null"
          (click)="tagBox.focus()"
        >
          @for (tag of tags(); track tag) {
            <span class="badge bg-brand-soft text-brand">
              {{ tag }}
              <button type="button" class="rounded-full hover:bg-brand/10" [attr.aria-label]="i18n.t('form.removeTag', { tag })" (click)="removeTag(tag)">
                <nb-icon name="x" [size]="12" />
              </button>
            </span>
          }
          <input
            #tagBox
            class="min-w-24 flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
            [id]="id"
            [placeholder]="tags().length ? '' : i18n.t('form.addTag')"
            [attr.aria-describedby]="describedBy()"
            (keydown)="onTagKey($event)"
            (blur)="addTag($any($event.target)); touched.emit()"
          />
        </div>
      }
      @case ('relation') {
        <div class="relative">
          <input
            class="input pe-9"
            role="combobox"
            autocomplete="off"
            [id]="id"
            [attr.aria-expanded]="open()"
            [attr.aria-controls]="id + '-list'"
            [attr.aria-invalid]="error() ? true : null"
            [attr.aria-describedby]="describedBy()"
            [placeholder]="i18n.t('form.searchRelation')"
            [value]="open() ? query() : relationLabel()"
            (focus)="openPicker()"
            (input)="search(asText($event))"
            (keydown)="onPickerKey($event)"
            (blur)="closeSoon(); touched.emit()"
          />
          <nb-icon name="chevron-down" class="pointer-events-none absolute end-3 top-2.5 text-muted" [size]="16" />
          @if (open()) {
            <ul class="menu inset-x-0 max-h-64 overflow-auto" role="listbox" [id]="id + '-list'">
              @if (!f.required) {
                <li role="option" [attr.aria-selected]="!value()" class="menu-item cursor-pointer text-muted" (mousedown)="pick(null)">
                  {{ i18n.t('common.none') }}
                </li>
              }
              @for (o of options(); track o.id; let i = $index) {
                <li
                  role="option"
                  [attr.aria-selected]="o.id === value()"
                  class="menu-item cursor-pointer"
                  [class.bg-surface]="i === active()"
                  (mousedown)="pick(o)"
                >
                  {{ labelOf(o) }}
                </li>
              } @empty {
                <li class="px-2.5 py-1.5 text-sm text-muted">{{ loading() ? i18n.t('common.loading') : i18n.t('cmd.noResults') }}</li>
              }
            </ul>
          }
        </div>
      }
      @case ('image') {
        <div class="flex items-center gap-3">
          @if (str()) {
            <img [src]="str()" alt="" class="size-10 rounded-md object-cover ring-1 ring-line" />
          }
          <input
            class="input"
            type="url"
            [id]="id"
            [value]="str()"
            placeholder="https://"
            [attr.aria-invalid]="error() ? true : null"
            [attr.aria-describedby]="describedBy()"
            (input)="value.set(asText($event))"
            (blur)="touched.emit()"
          />
        </div>
      }
      @default {
        <div class="relative">
          @if (f.type === 'money') {
            <span class="pointer-events-none absolute start-3 top-2 text-sm text-muted">{{ currencySymbol() }}</span>
          }
          <input
            class="input"
            [class.ps-8]="f.type === 'money'"
            [class.pe-8]="f.type === 'percent'"
            [id]="id"
            [type]="htmlType()"
            [value]="inputValue()"
            [attr.placeholder]="f.placeholder ?? null"
            [attr.min]="f.min ?? null"
            [attr.max]="f.max ?? null"
            [attr.step]="f.type === 'money' ? '0.01' : f.type === 'number' || f.type === 'percent' ? 'any' : null"
            [attr.maxlength]="f.maxLength ?? null"
            [attr.inputmode]="numeric() ? 'decimal' : null"
            [attr.aria-invalid]="error() ? true : null"
            [attr.aria-describedby]="describedBy()"
            (input)="onInput($event)"
            (blur)="touched.emit()"
          />
          @if (f.type === 'percent') {
            <span class="pointer-events-none absolute end-3 top-2 text-sm text-muted">%</span>
          }
        </div>
      }
    }

    @if (error(); as e) {
      <p class="field-error" [id]="id + '-err'" role="alert">{{ e }}</p>
    } @else if (f.help) {
      <p class="field-help" [id]="id + '-help'">{{ i18n.text(f.help) }}</p>
    }
  `,
})
export class FieldInputComponent {
  readonly field = input.required<FieldDef>();
  readonly value = model<unknown>();
  /** Translated error message to show, or null. */
  readonly error = input<string | null>(null);
  readonly currency = input('USD');
  readonly touched = output();

  protected readonly i18n = inject(I18n);
  private readonly registry = inject(ResourceRegistry);
  private readonly relations = inject(RelationLabels);
  protected readonly id = `nb-field-${nextId++}`;

  protected readonly numeric = computed(() => ['number', 'money', 'percent'].includes(this.field().type));
  protected readonly str = computed(() => (this.value() == null ? '' : String(this.value())));
  protected readonly tags = computed(() => (Array.isArray(this.value()) ? (this.value() as string[]) : []));
  protected readonly describedBy = computed(() =>
    this.error() ? `${this.id}-err` : this.field().help ? `${this.id}-help` : null,
  );

  protected readonly htmlType = computed(() => {
    switch (this.field().type) {
      case 'email':
        return 'email';
      case 'url':
        return 'url';
      case 'number':
      case 'money':
      case 'percent':
        return 'number';
      case 'date':
        return 'date';
      case 'datetime':
        return 'datetime-local';
      default:
        return 'text';
    }
  });

  /** Dates are stored as ISO strings; inputs want YYYY-MM-DD or YYYY-MM-DDTHH:mm in local time. */
  protected readonly inputValue = computed(() => {
    const v = this.value();
    if (v == null || v === '') return '';
    if (this.field().type === 'date') return String(v).slice(0, 10);
    if (this.field().type === 'datetime') {
      const d = new Date(String(v));
      if (Number.isNaN(d.getTime())) return '';
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 16);
    }
    return String(v);
  });

  protected readonly currencySymbol = computed(() => {
    // Same symbol the tables show (see formatMoney), so "$" in Arabic too, not "US$".
    const parts = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: this.field().currency ?? this.currency(),
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0);
    return parts.find((p) => p.type === 'currency')?.value ?? '$';
  });

  protected onInput(e: Event) {
    const raw = this.asText(e);
    const type = this.field().type;
    if (this.numeric()) this.value.set(raw === '' ? null : Number(raw));
    else if (type === 'datetime') this.value.set(raw ? new Date(raw).toISOString() : null);
    else this.value.set(raw);
  }

  protected asText(e: Event): string {
    return (e.target as HTMLInputElement).value;
  }

  // Tags
  protected onTagKey(e: KeyboardEvent) {
    const el = e.target as HTMLInputElement;
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      this.addTag(el);
    } else if (e.key === 'Backspace' && !el.value && this.tags().length) {
      this.value.set(this.tags().slice(0, -1));
    }
  }
  protected addTag(el: HTMLInputElement) {
    const tag = el.value.trim();
    el.value = '';
    if (tag && !this.tags().includes(tag)) this.value.set([...this.tags(), tag]);
  }
  protected removeTag(tag: string) {
    this.value.set(this.tags().filter((t) => t !== tag));
  }

  // Relation picker
  protected readonly open = signal(false);
  protected readonly query = signal('');
  protected readonly options = signal<Row[]>([]);
  protected readonly loading = signal(false);
  protected readonly active = signal(0);
  private searchTimer?: ReturnType<typeof setTimeout>;
  private closeTimer?: ReturnType<typeof setTimeout>;

  protected readonly relationLabel = computed(() => {
    const rel = this.field().relation;
    if (!rel || this.value() == null || this.value() === '') return '';
    return this.relations.label(rel.resource, rel.labelField, this.value()) ?? '';
  });

  protected labelOf(row: Row): string {
    return String(getPath(row, this.field().relation?.labelField ?? 'name') ?? row.id);
  }

  protected openPicker() {
    clearTimeout(this.closeTimer);
    this.open.set(true);
    this.query.set('');
    this.search('');
  }

  protected search(q: string) {
    this.query.set(q);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.load(q), 200);
  }

  private async load(q: string) {
    const rel = this.field().relation;
    if (!rel) return;
    this.loading.set(true);
    try {
      const def = this.registry.get(rel.resource);
      const res = await this.registry.provider(rel.resource).list(rel.resource, {
        page: 1,
        pageSize: 8,
        search: q || undefined,
        sort: def?.titleField,
        order: 'asc',
      });
      this.options.set(res.data);
      this.active.set(0);
      this.relations.remember(rel.resource, rel.labelField, res.data);
    } finally {
      this.loading.set(false);
    }
  }

  protected onPickerKey(e: KeyboardEvent) {
    const n = this.options().length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.active.update((i) => Math.min(n - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.active.update((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && this.open()) {
      e.preventDefault();
      const o = this.options()[this.active()];
      if (o) this.pick(o);
    } else if (e.key === 'Escape') {
      this.open.set(false);
    }
  }

  protected pick(row: Row | null) {
    this.value.set(row ? row.id : null);
    this.open.set(false);
  }

  protected closeSoon() {
    this.closeTimer = setTimeout(() => this.open.set(false), 150);
  }
}

