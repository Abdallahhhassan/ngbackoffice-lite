import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmService } from './core/confirm.service';
import { I18n } from './core/i18n/i18n.service';
import { SettingsService } from './core/settings.service';
import { ThemeService } from './core/theme.service';
import { ToastService } from './core/toast.service';
import { IconComponent } from './widgets/icon.component';

@Component({
  selector: 'nb-root',
  imports: [RouterOutlet, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'confirm.current()?.resolve(false)' },
  template: `
    <router-outlet />

    <!-- Toasts -->
    <div class="pointer-events-none fixed bottom-4 end-4 z-[60] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="card pointer-events-auto flex items-start gap-3 p-3 text-sm shadow-lg" role="status">
          <span [class]="t.kind === 'error' ? 'text-danger' : t.kind === 'info' ? 'text-info' : 'text-success'">
            <nb-icon [name]="t.kind === 'error' ? 'alert' : t.kind === 'info' ? 'info' : 'check'" [size]="18" />
          </span>
          <p class="flex-1">{{ t.text }}</p>
          @if (t.action) {
            <button class="font-medium text-brand hover:underline" (click)="t.action.run(); toast.dismiss(t.id)">{{ t.action.label }}</button>
          }
          <button class="text-muted hover:text-fg" [attr.aria-label]="i18n.t('common.close')" (click)="toast.dismiss(t.id)">
            <nb-icon name="x" [size]="16" />
          </button>
        </div>
      }
    </div>

    <!-- Confirm dialog -->
    @if (confirm.current(); as c) {
      <div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
        <div class="card w-full max-w-sm p-6" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text">
          <h2 id="confirm-title" class="font-semibold">{{ c.title }}</h2>
          @if (c.message) {
            <p id="confirm-text" class="mt-2 text-sm text-muted">{{ c.message }}</p>
          }
          <div class="mt-6 flex justify-end gap-2">
            <button class="btn-secondary" (click)="c.resolve(false)">{{ i18n.t('common.cancel') }}</button>
            <button [class]="c.danger ? 'btn-danger' : 'btn-primary'" (click)="c.resolve(true)">{{ c.confirmLabel }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class AppComponent {
  protected readonly toast = inject(ToastService);
  protected readonly confirm = inject(ConfirmService);
  protected readonly i18n = inject(I18n);
  // Created here so theme, density and brand color apply before the first page renders.
  private readonly theme = inject(ThemeService);
  private readonly settings = inject(SettingsService);
}
