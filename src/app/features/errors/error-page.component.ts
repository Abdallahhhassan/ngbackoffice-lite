import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../../core/i18n/i18n.service';

/** 404 and 403 pages. The route passes `kind` through route data. */
@Component({
  selector: 'nb-error-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto flex max-w-md flex-col items-center py-24 text-center">
      <p class="text-6xl font-bold text-brand">{{ kind() === 'forbidden' ? '403' : '404' }}</p>
      <h1 class="mt-4 text-2xl font-semibold">{{ i18n.t(kind() === 'forbidden' ? 'error.forbidden' : 'error.notFound') }}</h1>
      <p class="mt-2 text-muted">{{ i18n.t(kind() === 'forbidden' ? 'error.forbiddenText' : 'error.notFoundText') }}</p>
      <a routerLink="/" class="btn-primary mt-8">{{ i18n.t('error.home') }}</a>
    </div>
  `,
})
export class ErrorPageComponent {
  readonly kind = input<'not-found' | 'forbidden'>('not-found');
  protected readonly i18n = inject(I18n);
}
