import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n } from '../../core/i18n/i18n.service';
import { SettingsService } from '../../core/settings.service';
import { IconComponent } from '../../widgets/icon.component';
import { formatValue, getPath, type FieldDef, type Row } from '../core';
import { TONE_CLASSES } from './helpers';
import { RelationLabels } from './relation-labels.service';

/** Shows one field of a record, the right way for its type. Used by tables and detail pages. */
@Component({
  selector: 'nb-field-value',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let v = value();
    @if (v === undefined || v === null || v === '' || (isArray(v) && !v.length)) {
      <span class="text-muted">–</span>
    } @else {
      @switch (field().type) {
        @case ('select') {
          <span class="badge" [class]="toneClass()">{{ text() }}</span>
        }
        @case ('boolean') {
          @if (v) {
            <span class="inline-flex items-center gap-1 text-success"><nb-icon name="check" [size]="16" />{{ i18n.t('common.yes') }}</span>
          } @else {
            <span class="inline-flex items-center gap-1 text-muted"><nb-icon name="x" [size]="16" />{{ i18n.t('common.no') }}</span>
          }
        }
        @case ('tags') {
          <span class="flex flex-wrap gap-1">
            @for (tag of asArray(v); track tag) {
              <span class="badge bg-surface text-muted ring-1 ring-line">{{ i18n.text(tag) }}</span>
            }
          </span>
        }
        @case ('email') {
          <a class="text-brand hover:underline" [href]="'mailto:' + v" (click)="$event.stopPropagation()">{{ v }}</a>
        }
        @case ('url') {
          @if (safeUrl(); as href) {
            <a class="text-brand hover:underline" [href]="href" target="_blank" rel="noopener noreferrer" (click)="$event.stopPropagation()">{{ v }}</a>
          } @else {
            {{ v }}
          }
        }
        @case ('image') {
          <img [src]="v" alt="" class="size-9 rounded-md object-cover ring-1 ring-line" loading="lazy" />
        }
        @case ('relation') {
          <span>{{ relationLabel() ?? '…' }}</span>
        }
        @case ('textarea') {
          <span class="whitespace-pre-line" [class.line-clamp-2]="compact()">{{ v }}</span>
        }
        @default {
          <span [class.tabular-nums]="numeric()">{{ text() }}</span>
        }
      }
    }
  `,
})
export class FieldValueComponent {
  readonly field = input.required<FieldDef>();
  readonly row = input.required<Row>();
  readonly currency = input<string | undefined>(undefined);
  /** Shorter rendering for table cells. */
  readonly compact = input(false);

  protected readonly i18n = inject(I18n);
  private readonly relations = inject(RelationLabels);
  private readonly settings = inject(SettingsService);

  protected readonly value = computed(() => getPath(this.row(), this.field().key));
  protected readonly numeric = computed(() => ['number', 'money', 'percent'].includes(this.field().type));

  protected readonly text = computed(() => {
    const f = this.field();
    const raw = formatValue(f, this.value(), {
      locale: this.i18n.intlLocale(),
      currency: this.currency() ?? this.settings.value().currency,
      yes: this.i18n.t('common.yes'),
      no: this.i18n.t('common.no'),
    });
    return f.type === 'select' ? this.i18n.text(raw) : raw;
  });

  protected readonly toneClass = computed(() => {
    const opt = this.field().options?.find((o) => o.value === this.value());
    return TONE_CLASSES[opt?.tone ?? 'neutral'];
  });

  protected readonly relationLabel = computed(() => {
    const rel = this.field().relation;
    if (!rel) return String(this.value());
    if (rel.display) {
      const embedded = getPath(this.row(), rel.display);
      if (embedded !== undefined && embedded !== null) return String(embedded);
    }
    return this.relations.label(rel.resource, rel.labelField, this.value());
  });

  /** Only http(s) links are clickable, so a stored `javascript:` value can't run. */
  protected readonly safeUrl = computed(() => {
    try {
      const u = new URL(String(this.value()));
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
    } catch {
      return null;
    }
  });

  protected isArray(v: unknown): v is unknown[] {
    return Array.isArray(v);
  }
  protected asArray(v: unknown): string[] {
    return Array.isArray(v) ? v.map(String) : [];
  }
}
