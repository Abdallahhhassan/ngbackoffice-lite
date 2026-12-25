import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18n } from '../core/i18n/i18n.service';
import { ThemeService } from '../core/theme.service';
import { IconComponent } from '../widgets/icon.component';
import { LogoComponent } from './logo.component';

@Component({
  selector: 'nb-auth-layout',
  imports: [RouterOutlet, LogoComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-1 min-h-screen lg:grid-cols-2">
      <div class="flex flex-col p-6 sm:p-10">
        <div class="flex items-center justify-between">
          <nb-logo />
          <div class="flex gap-1">
            <button class="btn-icon" (click)="theme.toggle()" [attr.aria-label]="i18n.t('nav.theme')"><nb-icon [name]="theme.dark() ? 'sun' : 'moon'" /></button>
          </div>
        </div>
        <main class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <router-outlet />
        </main>
      </div>
      <div class="relative hidden overflow-hidden bg-brand lg:flex lg:flex-col lg:justify-end lg:p-12">
        <svg class="absolute inset-0 size-full opacity-20" aria-hidden="true">
          <defs>
            <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0v32" fill="none" stroke="#fff" stroke-width="1" /></pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
        <div class="relative max-w-md text-white">
          <h2 class="text-3xl font-semibold tracking-tight">{{ i18n.t('auth.side.title') }}</h2>
          <p class="mt-3 text-white/80">{{ i18n.t('auth.side.text') }}</p>
        </div>
      </div>
    </div>
  `,
})
export class AuthLayoutComponent {
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(ThemeService);
}
