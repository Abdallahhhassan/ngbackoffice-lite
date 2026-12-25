import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Replace the mark and the name with your own brand. */
@Component({
  selector: 'nb-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-2 font-semibold text-fg">
      <svg class="size-8 shrink-0" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" class="fill-brand" />
        <path d="M10 22V10l12 12V10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      @if (!compact()) {
        <span class="text-[17px] tracking-tight">NgBackoffice</span>
      } @else {
        <span class="sr-only">NgBackoffice</span>
      }
    </span>
  `,
})
export class LogoComponent {
  readonly compact = input(false);
}
