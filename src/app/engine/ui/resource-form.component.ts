import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ConfirmService } from '../../core/confirm.service';
import { I18n } from '../../core/i18n/i18n.service';
import type { TranslationKey } from '../../core/i18n/en';
import { ToastService } from '../../core/toast.service';
import { IconComponent } from '../../widgets/icon.component';
import { getPath, setPath, validateField, ValidationFailed, type FieldDef, type FieldError, type Row } from '../core';
import { ResourceRegistry } from '../backoffice';
import { FieldInputComponent } from './field-input.component';
import { formFields, messageOf } from './helpers';

/** Create and edit page for any resource, built from its field list. */
@Component({
  selector: 'nb-resource-form',
  imports: [RouterLink, IconComponent, FieldInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
  template: `
    @let d = def();
    <a class="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg" [routerLink]="backLink()">
      <nb-icon name="chevron-left" [size]="16" [flip]="true" />{{ i18n.t('common.back') }}
    </a>
    <h1 class="page-title mb-6">
      {{ isEdit() ? i18n.t('form.editTitle', { name: singular() }) : i18n.t('form.createTitle', { name: i18n.text(d.singular) }) }}
    </h1>

    @if (loadError()) {
      <div class="card p-10 text-center">
        <p class="font-medium">{{ loadError() }}</p>
        <a class="btn-secondary mt-4" [routerLink]="['/', d.name]">{{ i18n.text(d.label) }}</a>
      </div>
    } @else if (loading()) {
      <div class="card grid grid-cols-1 gap-6 p-6 md:grid-cols-2">
        @for (i of [1, 2, 3, 4, 5, 6]; track i) {
          <div><div class="skeleton mb-2 h-4 w-24"></div><div class="skeleton h-10 w-full"></div></div>
        }
      </div>
    } @else {
      <form class="card" novalidate (submit)="$event.preventDefault(); save()">
        <div class="grid grid-cols-1 gap-x-6 gap-y-5 p-6 md:grid-cols-2">
          @for (f of fields(); track f.key) {
            <nb-field-input
              [class]="wide(f) ? 'md:col-span-2' : ''"
              [field]="f"
              [value]="valueOf(f)"
              (valueChange)="set(f, $event)"
              (touched)="touch(f)"
              [error]="errorText(f)"
              [currency]="d.currency ?? 'USD'"
            />
          }
        </div>
        <div class="sticky bottom-0 flex items-center justify-end gap-2 rounded-b-xl border-t border-line bg-card/95 px-6 py-4 backdrop-blur">
          @if (submitted() && hasErrors()) {
            <p class="me-auto text-sm text-danger" role="alert">{{ i18n.t('form.fixErrors') }}</p>
          }
          <a class="btn-secondary" [routerLink]="backLink()">{{ i18n.t('common.cancel') }}</a>
          <button class="btn-primary" type="submit" [disabled]="saving()">
            {{ saving() ? i18n.t('common.saving') : i18n.t('common.save') }}
          </button>
        </div>
      </form>
    }
  `,
})
export class ResourceFormComponent {
  readonly resource = input.required<string>();
  /** Present on /:resource/:id/edit, empty on /:resource/new. */
  readonly id = input<string>();

  protected readonly i18n = inject(I18n);
  private readonly registry = inject(ResourceRegistry);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly def = computed(() => this.registry.require(this.resource()));
  protected readonly fields = computed(() => formFields(this.def()));
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly singular = computed(() => {
    const s = this.i18n.text(this.def().singular);
    return this.i18n.locale() === 'en' ? s.toLowerCase() : s;
  });
  protected readonly backLink = computed(() =>
    this.isEdit() ? ['/', this.def().name, this.id()] : ['/', this.def().name],
  );

  protected readonly model = signal<Record<string, unknown>>({});
  private initial = '{}';
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  private readonly touchedFields = signal<Set<string>>(new Set());
  private readonly serverErrors = signal<Record<string, string>>({});
  private saved = false;

  constructor() {
    effect(() => {
      const def = this.def();
      const id = this.id();
      untracked(() => void this.init(def.name, id));
    });
  }

  private async init(resource: string, id: string | undefined) {
    this.submitted.set(false);
    this.touchedFields.set(new Set());
    this.serverErrors.set({});
    this.loadError.set(null);
    if (!id) {
      const blank: Record<string, unknown> = {};
      for (const f of this.fields()) {
        if (f.defaultValue !== undefined) setPath(blank, f.key, structuredClone(f.defaultValue));
        else if (f.type === 'boolean') setPath(blank, f.key, false);
        else if (f.type === 'tags') setPath(blank, f.key, []);
      }
      this.model.set(blank);
      this.initial = JSON.stringify(blank);
      return;
    }
    this.loading.set(true);
    try {
      const row = await this.registry.provider(resource).get(resource, id);
      this.model.set(row);
      this.initial = JSON.stringify(row);
    } catch (err) {
      const status = (err as { status?: number }).status;
      this.loadError.set(
        status === 404
          ? this.i18n.t('show.notFound', { name: this.i18n.text(this.def().singular) })
          : messageOf(err, this.i18n.t('common.error')),
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected valueOf(f: FieldDef) {
    return getPath(this.model(), f.key);
  }

  protected set(f: FieldDef, value: unknown) {
    this.model.update((m) => setPath(structuredClone(m), f.key, value));
    if (this.serverErrors()[f.key]) {
      this.serverErrors.update((e) => {
        const { [f.key]: _, ...rest } = e;
        return rest;
      });
    }
  }

  protected touch(f: FieldDef) {
    this.touchedFields.update((s) => new Set(s).add(f.key));
  }

  private readonly clientErrors = computed(() => {
    const out: Record<string, FieldError> = {};
    for (const f of this.fields()) {
      const e = validateField(f, getPath(this.model(), f.key));
      if (e) out[f.key] = e;
    }
    return out;
  });

  protected readonly hasErrors = computed(
    () => Object.keys(this.clientErrors()).length > 0 || Object.keys(this.serverErrors()).length > 0,
  );

  protected errorText(f: FieldDef): string | null {
    const server = this.serverErrors()[f.key];
    if (server) return server;
    if (!this.submitted() && !this.touchedFields().has(f.key)) return null;
    const e = this.clientErrors()[f.key];
    if (!e) return null;
    if (e.key === 'pattern' && e.message) return this.i18n.text(e.message);
    return this.i18n.t(`err.${e.key}` as TranslationKey, e.params);
  }

  protected wide(f: FieldDef) {
    return (f.width ?? (f.type === 'textarea' || f.type === 'tags' ? 'full' : 'half')) === 'full';
  }

  protected async save() {
    this.submitted.set(true);
    if (Object.keys(this.clientErrors()).length) {
      // Move focus to the first invalid field so keyboard and screen-reader users land on it.
      queueMicrotask(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus());
      return;
    }
    const def = this.def();
    const payload: Record<string, unknown> = {};
    for (const f of this.fields()) setPath(payload, f.key, getPath(this.model(), f.key) ?? null);

    this.saving.set(true);
    try {
      const provider = this.registry.provider(def);
      let row: Row;
      if (this.isEdit()) {
        row = await provider.update(def.name, this.id()!, payload);
        this.toast.success(this.i18n.t('form.saved'));
      } else {
        row = await provider.create(def.name, payload);
        this.toast.success(this.i18n.t('form.created', { name: this.i18n.text(def.singular) }));
      }
      this.saved = true;
      void this.router.navigate(['/', def.name, row.id]);
    } catch (err) {
      if (err instanceof ValidationFailed) {
        this.serverErrors.set(err.fieldErrors);
        this.toast.error(err.message || this.i18n.t('form.fixErrors'));
      } else {
        this.toast.error(messageOf(err, this.i18n.t('common.error')));
      }
    } finally {
      this.saving.set(false);
    }
  }

  /** Used by the unsaved-changes guard on the form routes. */
  isDirty(): boolean {
    return !this.saved && !this.loading() && JSON.stringify(this.model()) !== this.initial;
  }

  canLeave(): Promise<boolean> | boolean {
    if (!this.isDirty()) return true;
    return this.confirm.ask({
      title: this.i18n.t('form.unsaved'),
      confirmLabel: this.i18n.t('common.close'),
    });
  }

  protected onBeforeUnload(e: BeforeUnloadEvent) {
    if (this.isDirty()) e.preventDefault();
  }
}
