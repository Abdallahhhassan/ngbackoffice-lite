import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from '../../core/i18n/i18n.service';
import { SettingsService, type AppSettings } from '../../core/settings.service';
import { ThemeService, type ThemeMode } from '../../core/theme.service';
import { ToastService } from '../../core/toast.service';

const BRANDS = ['#4f46e5', '#0ea5e9', '#059669', '#d97706', '#e11d48', '#7c3aed', '#0f172a'];

@Component({
  selector: 'nb-settings',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title mb-6">{{ i18n.t('settings.title') }}</h1>
    <form class="space-y-6" (ngSubmit)="save()">
      <section class="card">
        <h2 class="border-b border-line px-6 py-4 font-semibold">{{ i18n.t('settings.general') }}</h2>
        <div class="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <div>
            <label class="label" for="company">{{ i18n.t('settings.company') }}</label>
            <input id="company" class="input" name="company" [(ngModel)]="form.company" />
          </div>
          <div>
            <label class="label" for="currency">{{ i18n.t('settings.currency') }}</label>
            <select id="currency" class="input" name="currency" [(ngModel)]="form.currency">
              @for (c of currencies; track c) {
                <option [value]="c">{{ c }}</option>
              }
            </select>
          </div>
          <div>
            <label class="label" for="tz">{{ i18n.t('settings.timezone') }}</label>
            <input id="tz" class="input" name="timezone" [(ngModel)]="form.timezone" />
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="border-b border-line px-6 py-4 font-semibold">{{ i18n.t('settings.appearance') }}</h2>
        <div class="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <fieldset>
            <legend class="label">{{ i18n.t('settings.theme') }}</legend>
            <div class="inline-flex rounded-lg border border-line p-1">
              @for (m of modes; track m) {
                <button type="button" class="rounded-md px-3 py-1.5 text-sm" [class.bg-brand-soft]="theme.mode() === m" [class.text-brand]="theme.mode() === m" [attr.aria-pressed]="theme.mode() === m" (click)="theme.set(m)">
                  {{ i18n.t($any('theme.' + m)) }}
                </button>
              }
            </div>
          </fieldset>
          <fieldset>
            <legend class="label">{{ i18n.t('settings.density') }}</legend>
            <div class="inline-flex rounded-lg border border-line p-1">
              @for (d of densities; track d) {
                <button type="button" class="rounded-md px-3 py-1.5 text-sm" [class.bg-brand-soft]="form.density === d" [class.text-brand]="form.density === d" [attr.aria-pressed]="form.density === d" (click)="form.density = d; preview()">
                  {{ i18n.t($any('settings.density.' + d)) }}
                </button>
              }
            </div>
          </fieldset>
          <fieldset>
            <legend class="label">{{ i18n.t('settings.brand') }}</legend>
            <div class="flex flex-wrap gap-2">
              @for (b of brands; track b) {
                <button
                  type="button"
                  class="size-8 rounded-full ring-offset-2 ring-offset-card transition"
                  [style.background]="b"
                  [class.ring-2]="(form.brand ?? brands[0]) === b"
                  [class.ring-fg]="(form.brand ?? brands[0]) === b"
                  [attr.aria-label]="b"
                  [attr.aria-pressed]="(form.brand ?? brands[0]) === b"
                  (click)="form.brand = b === brands[0] ? null : b; preview()"
                ></button>
              }
            </div>
          </fieldset>
        </div>
      </section>

      <section class="card">
        <h2 class="border-b border-line px-6 py-4 font-semibold">{{ i18n.t('settings.notifications') }}</h2>
        <div class="space-y-4 p-6">
          @for (n of notifications; track n.key) {
            <label class="flex items-center gap-3 text-sm">
              <input type="checkbox" class="size-4 accent-brand" [name]="n.key" [(ngModel)]="form[n.key]" />
              {{ i18n.t($any(n.label)) }}
            </label>
          }
        </div>
      </section>

      <div class="flex justify-end">
        <button class="btn-primary" type="submit" [disabled]="saving()">{{ i18n.t('common.save') }}</button>
      </div>
    </form>
  `,
})
export class SettingsComponent {
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(ThemeService);
  private readonly settings = inject(SettingsService);
  private readonly toast = inject(ToastService);

  protected readonly currencies = ['USD', 'EUR', 'GBP', 'EGP', 'AED', 'SAR'];
  protected readonly modes: ThemeMode[] = ['light', 'dark', 'system'];
  protected readonly densities: AppSettings['density'][] = ['comfortable', 'compact'];
  protected readonly brands = BRANDS;
  protected readonly notifications = [
    { key: 'notifyOrders', label: 'settings.notifyOrders' },
    { key: 'notifyStock', label: 'settings.notifyStock' },
    { key: 'notifyWeekly', label: 'settings.notifyWeekly' },
  ] as const;

  protected form: AppSettings = { ...this.settings.value() };
  protected readonly saving = signal(false);

  /** Shows density and color changes right away; Save keeps them. */
  protected preview() {
    this.settings.apply(this.form);
  }

  protected save() {
    this.settings.save({ ...this.form });
    this.toast.success(this.i18n.t('settings.saved'));
  }
}
