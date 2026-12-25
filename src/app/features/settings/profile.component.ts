import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { I18n } from '../../core/i18n/i18n.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'nb-profile',
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title mb-6">{{ i18n.t('profile.title') }}</h1>
    <form class="card max-w-xl space-y-5 p-6" (ngSubmit)="save()">
      <div>
        <label class="label" for="pname">{{ i18n.t('auth.name') }}</label>
        <input id="pname" class="input" name="name" required [(ngModel)]="name" />
      </div>
      <div>
        <label class="label" for="pemail">{{ i18n.t('auth.email') }}</label>
        <input id="pemail" class="input" type="email" name="email" required [(ngModel)]="email" />
      </div>
      <div class="flex justify-end">
        <button class="btn-primary" type="submit">{{ i18n.t('common.save') }}</button>
      </div>
    </form>
  `,
})
export class ProfileComponent {
  protected readonly i18n = inject(I18n);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  protected name = this.auth.user()?.name ?? '';
  protected email = this.auth.user()?.email ?? '';

  protected save() {
    const u = this.auth.user();
    if (!u || !this.name.trim() || !this.email.trim()) return;
    this.auth.setUser({ ...u, name: this.name.trim(), email: this.email.trim() });
    this.toast.success(this.i18n.t('profile.saved'));
  }
}
