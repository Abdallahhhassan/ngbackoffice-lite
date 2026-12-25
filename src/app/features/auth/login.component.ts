import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { APP_CONFIG } from '../../app.config.tokens';
import { AuthService } from '../../core/auth.service';
import { I18n } from '../../core/i18n/i18n.service';

@Component({
  selector: 'nb-login',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="text-2xl font-semibold tracking-tight">{{ i18n.t('auth.signin.title') }}</h1>
    @if (config.demo) {
      <p class="mt-2 rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand">{{ i18n.t('auth.signin.sub') }}</p>
    }
    <form class="mt-6 space-y-4" (ngSubmit)="submit()">
      <div>
        <label class="label" for="email">{{ i18n.t('auth.email') }}</label>
        <input id="email" class="input" type="email" name="email" autocomplete="email" required [(ngModel)]="email" />
      </div>
      <div>
        <label class="label" for="password">{{ i18n.t('auth.password') }}</label>
        <input id="password" class="input" type="password" name="password" autocomplete="current-password" required [(ngModel)]="password" />
      </div>
      <button class="btn-primary w-full" type="submit" [disabled]="busy()">{{ i18n.t('auth.signin.submit') }}</button>
    </form>
  `,
})
export class LoginComponent {
  /** `?next=/orders` returns there after sign-in. */
  readonly next = input<string>();
  protected readonly i18n = inject(I18n);
  protected readonly config = inject(APP_CONFIG);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected email = this.config.demo ? 'demo@ngbackoffice.dev' : '';
  protected password = this.config.demo ? 'demo1234' : '';
  protected readonly busy = signal(false);

  protected async submit() {
    if (!this.email || !this.password) return;
    this.busy.set(true);
    try {
      await this.auth.login(this.email, this.password);
      const next = this.next();
      // Only follow internal paths, so a crafted link can't send people elsewhere.
      void this.router.navigateByUrl(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } finally {
      this.busy.set(false);
    }
  }
}
