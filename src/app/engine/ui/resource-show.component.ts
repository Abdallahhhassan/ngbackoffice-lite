import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ConfirmService } from '../../core/confirm.service';
import { I18n } from '../../core/i18n/i18n.service';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../widgets/icon.component';
import { can, getPath, type ResourceDef, type Row } from '../core';
import { ResourceRegistry } from '../backoffice';
import { FieldValueComponent } from './field-value.component';
import { messageOf } from './helpers';

/** Detail page for any resource. */
@Component({
  selector: 'nb-resource-show',
  imports: [RouterLink, IconComponent, FieldValueComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let d = def();
    <a class="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg" [routerLink]="['/', d.name]">
      <nb-icon name="chevron-left" [size]="16" [flip]="true" />{{ i18n.text(d.label) }}
    </a>

    @if (error()) {
      <div class="card p-10 text-center">
        <nb-icon name="alert" class="mx-auto mb-3 text-muted" [size]="28" />
        <p class="font-medium">{{ error() }}</p>
        <a class="btn-secondary mt-4" [routerLink]="['/', d.name]">{{ i18n.text(d.label) }}</a>
      </div>
    } @else if (!row()) {
      <div class="skeleton mb-6 h-8 w-64"></div>
      <div class="card grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
        @for (i of [1, 2, 3, 4, 5, 6]; track i) {
          <div><div class="skeleton mb-2 h-3 w-20"></div><div class="skeleton h-5 w-40"></div></div>
        }
      </div>
    } @else {
      @let r = row()!;
      <div class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div class="flex items-center gap-4">
          @if (imageField(); as img) {
            @if (getPath(r, img)) {
              <img [src]="getPath(r, img)" alt="" class="size-14 rounded-xl object-cover ring-1 ring-line" />
            }
          }
          <div>
            <h1 class="page-title">{{ title() }}</h1>
            <p class="mt-1 text-sm text-muted">{{ i18n.text(d.singular) }} #{{ r.id }}</p>
          </div>
        </div>
        <div class="flex gap-2">
          @if (allowed('delete')) {
            <button class="btn-secondary text-danger" (click)="remove()" [disabled]="deleting()">
              <nb-icon name="trash" [size]="16" />{{ i18n.t('common.delete') }}
            </button>
          }
          @if (allowed('edit')) {
            <a class="btn-primary" [routerLink]="['/', d.name, r.id, 'edit']"><nb-icon name="edit" [size]="16" />{{ i18n.t('common.edit') }}</a>
          }
        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section class="card lg:col-span-2" aria-labelledby="details-h">
          <h2 id="details-h" class="border-b border-line px-6 py-4 font-semibold">{{ i18n.t('show.details') }}</h2>
          <dl class="grid grid-cols-1 gap-x-6 gap-y-5 p-6 sm:grid-cols-2">
            @for (f of shownFields(); track f.key) {
              <div [class]="f.type === 'textarea' ? 'sm:col-span-2' : ''">
                <dt class="text-xs font-medium uppercase tracking-wide text-muted">{{ i18n.text(f.label) }}</dt>
                <dd class="mt-1 text-sm">
                  @if (f.type === 'relation' && f.relation && getPath(r, f.key) != null) {
                    <a class="text-brand hover:underline" [routerLink]="['/', f.relation.resource, getPath(r, f.key)]">
                      <nb-field-value [field]="f" [row]="r" [currency]="d.currency" />
                    </a>
                  } @else {
                    <nb-field-value [field]="f" [row]="r" [currency]="d.currency" />
                  }
                </dd>
              </div>
            }
          </dl>
        </section>

        <aside class="space-y-6">
          <section class="card p-6">
            <h2 class="mb-4 font-semibold">{{ i18n.t('show.activity') }}</h2>
            <dl class="space-y-3 text-sm">
              @if (r['createdAt']) {
                <div class="flex justify-between gap-4"><dt class="text-muted">{{ i18n.t('show.created') }}</dt><dd>{{ i18n.date($any(r['createdAt']), { dateStyle: 'medium', timeStyle: 'short' }) }}</dd></div>
              }
              @if (r['updatedAt']) {
                <div class="flex justify-between gap-4"><dt class="text-muted">{{ i18n.t('show.updated') }}</dt><dd>{{ i18n.date($any(r['updatedAt']), { dateStyle: 'medium', timeStyle: 'short' }) }}</dd></div>
              }
            </dl>
          </section>
        </aside>
      </div>
    }
  `,
})
export class ResourceShowComponent {
  readonly resource = input.required<string>();
  readonly id = input.required<string>();

  protected readonly i18n = inject(I18n);
  private readonly registry = inject(ResourceRegistry);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly getPath = getPath;

  protected readonly def = computed(() => this.registry.require(this.resource()));
  protected readonly row = signal<Row | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly deleting = signal(false);

  protected readonly shownFields = computed(() =>
    this.def().fields.filter((f) => !f.hideInShow && f.key !== this.def().titleField && f.type !== 'image'),
  );
  protected readonly imageField = computed(() => this.def().fields.find((f) => f.type === 'image')?.key);
  protected readonly title = computed(() => {
    const r = this.row();
    return r ? String(getPath(r, this.def().titleField) ?? `#${r.id}`) : '';
  });

  constructor() {
    effect(() => {
      const def = this.def();
      const id = this.id();
      untracked(() => void this.load(def, id));
    });
  }

  private async load(def: ResourceDef, id: string) {
    this.row.set(null);
    this.error.set(null);
    try {
      this.row.set(await this.registry.provider(def).get(def.name, id));
    } catch (err) {
      const status = (err as { status?: number }).status;
      this.error.set(
        status === 404
          ? this.i18n.t('show.notFound', { name: this.i18n.text(def.singular).toLowerCase() })
          : messageOf(err, this.i18n.t('common.error')),
      );
    }
  }

  protected allowed(action: 'edit' | 'delete') {
    return can(this.def(), action, this.auth.role());
  }

  protected async remove() {
    const def = this.def();
    const ok = await this.confirm.ask({
      title: this.i18n.t('show.confirmDelete', { name: this.i18n.text(def.singular).toLowerCase() }),
      message: this.i18n.t('list.cantUndo'),
      confirmLabel: this.i18n.t('common.delete'),
    });
    if (!ok) return;
    this.deleting.set(true);
    try {
      await this.registry.provider(def).remove(def.name, this.id());
      this.toast.success(this.i18n.t('show.deleted', { name: this.i18n.text(def.singular) }));
      void this.router.navigate(['/', def.name]);
    } catch (err) {
      this.toast.error(messageOf(err, this.i18n.t('common.error')));
    } finally {
      this.deleting.set(false);
    }
  }
}
