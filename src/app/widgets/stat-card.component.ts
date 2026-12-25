import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { IconComponent } from './icon.component';

/**
 * KPI card: label, big number, change vs previous period and an optional sparkline.
 * Hover or tap the sparkline to read the value at that point.
 */
@Component({
  selector: 'nb-stat-card',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  template: `
    <div class="card overflow-hidden p-5">
      <div class="flex items-center justify-between gap-3">
        <p class="truncate text-sm font-medium text-muted">{{ label() }}</p>
        <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand"><nb-icon [name]="icon()" [size]="18" /></span>
      </div>
      <p class="mt-3 text-2xl font-semibold tracking-tight tabular-nums">{{ shown() }}</p>
      <div class="mt-2 flex min-h-8 items-end justify-between gap-3">
        @if (active() !== null && sparkLabels().length) {
          <p class="truncate text-xs text-muted">{{ sparkLabels()[active()!] }}</p>
        } @else if (change() !== null) {
          <p class="flex min-w-0 items-center gap-1 text-xs">
            <span class="inline-flex shrink-0 items-center gap-0.5 font-medium" [class.text-success]="change()! >= 0" [class.text-danger]="change()! < 0">
              <nb-icon [name]="change()! >= 0 ? 'arrow-up' : 'arrow-down'" [size]="12" />{{ abs() }}%
            </span>
            <span class="truncate text-muted">{{ caption() }}</span>
          </p>
        }
        @if (spark().length > 1) {
          <svg
            viewBox="0 0 80 28"
            class="h-8 w-24 shrink-0 cursor-crosshair touch-pan-y"
            dir="ltr"
            role="img"
            [attr.aria-label]="label()"
            (pointermove)="track($event)"
            (pointerdown)="track($event)"
            (pointerleave)="active.set(null)"
          >
            <path [attr.d]="sparkPath()" fill="none" stroke="var(--color-chart-1)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
            @if (activeDot(); as d) {
              <line [attr.x1]="d.x" [attr.x2]="d.x" y1="2" y2="26" stroke="var(--color-muted)" stroke-opacity="0.4" />
              <circle [attr.cx]="d.x" [attr.cy]="d.y" r="2.8" fill="var(--color-card)" stroke="var(--color-chart-1)" stroke-width="1.75" />
            }
          </svg>
        }
      </div>
    </div>
  `,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly icon = input('trend');
  /** Percent change vs the previous period, e.g. 12.5 or -3. */
  readonly change = input<number | null>(null);
  readonly caption = input('');
  readonly spark = input<number[]>([]);
  /** Formats one sparkline point for the big number while it's hovered. */
  readonly sparkFormat = input<((n: number) => string) | null>(null);
  /** A label per sparkline point (e.g. its date range), shown under the number while hovered. */
  readonly sparkLabels = input<string[]>([]);

  protected readonly active = signal<number | null>(null);
  protected readonly abs = computed(() => Math.abs(Math.round((this.change() ?? 0) * 10) / 10));

  private readonly dots = computed(() => {
    const s = this.spark();
    const max = Math.max(...s);
    const min = Math.min(...s);
    const range = max - min || 1;
    return s.map((v, i) => ({ x: 2 + (i / (s.length - 1)) * 76, y: 25 - ((v - min) / range) * 22 }));
  });
  protected readonly sparkPath = computed(() =>
    this.dots()
      .map((d, i) => `${i ? 'L' : 'M'}${d.x},${d.y}`)
      .join(' '),
  );
  protected readonly activeDot = computed(() => (this.active() === null ? null : this.dots()[this.active()!]));
  protected readonly shown = computed(() => {
    const i = this.active();
    const fmt = this.sparkFormat();
    return i !== null && fmt ? fmt(this.spark()[i]) : this.value();
  });

  protected track(e: PointerEvent) {
    const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
    if (!rect.width) return;
    const f = (e.clientX - rect.left) / rect.width;
    const n = this.spark().length;
    this.active.set(Math.max(0, Math.min(n - 1, Math.round(f * (n - 1)))));
  }
}
