import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { I18n } from '../../core/i18n/i18n.service';
import { can, type ResourceDef } from '../../engine/core';
import { ResourceRegistry } from '../../engine/backoffice';
import { IconComponent } from '../../widgets/icon.component';

/** Starter overview: one card per resource with its record count. Build your real dashboard here. */
@Component({
  selector: 'nb-dashboard',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title mb-6">{{ i18n.t('dash.title') }}</h1>
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      @for (c of cards(); track c.def.name) {
        <a class="card p-5 transition hover:border-brand/40" [routerLink]="['/', c.def.name]">
          <span class="flex size-9 items-center justify-center rounded-lg bg-brand-soft text-brand"><nb-icon [name]="c.def.icon ?? 'box'" /></span>
          <p class="mt-4 text-sm text-muted">{{ i18n.text(c.def.label) }}</p>
          <p class="mt-1 text-2xl font-semibold tabular-nums">{{ c.total === null ? '…' : i18n.number(c.total) }}</p>
        </a>
      }
    </div>
  `,
})
export class DashboardComponent {
  protected readonly i18n = inject(I18n);
  private readonly registry = inject(ResourceRegistry);
  private readonly auth = inject(AuthService);
  protected readonly cards = signal<{ def: ResourceDef; total: number | null }[]>([]);

  constructor() {
    const defs = this.registry.all.filter((d) => can(d, 'list', this.auth.role()));
    this.cards.set(defs.map((def) => ({ def, total: null })));
    defs.forEach((def, i) =>
      this.registry
        .provider(def)
        .list(def.name, { page: 1, pageSize: 1 })
        .then((r) => this.cards.update((list) => list.map((c, j) => (j === i ? { ...c, total: r.total } : c))))
        .catch(() => undefined),
    );
  }
}
