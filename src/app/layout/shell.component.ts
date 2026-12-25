import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { APP_CONFIG } from '../app.config.tokens';
import { APP_PAGES } from '../nav';
import { AuthService } from '../core/auth.service';
import { I18n } from '../core/i18n/i18n.service';
import type { TranslationKey } from '../core/i18n/en';
import { ThemeService } from '../core/theme.service';
import { ToastService } from '../core/toast.service';
import { can, type Role } from '../engine/core';
import { ResourceRegistry } from '../engine/backoffice';
import { IconComponent } from '../widgets/icon.component';
import { PRO_URL } from '../pro';
import { LogoComponent } from './logo.component';

interface NavLink {
  path: string;
  label: string;
  icon: string;
  exact?: boolean;
}

const COLLAPSE_KEY = 'nb-sidebar-collapsed';

@Component({
  selector: 'nb-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'userMenu.set(false)' },
  template: `
    <a href="#main" class="sr-only z-50 rounded bg-card px-3 py-2 focus:not-sr-only focus:fixed focus:start-3 focus:top-3">Skip to content</a>
    <div class="flex min-h-screen w-full">
      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 start-0 z-40 flex flex-col border-e border-line bg-card transition-all duration-200 lg:sticky lg:top-0 lg:h-screen"
        [class]="asideClass()"
        [attr.aria-label]="i18n.t('nav.menu')"
      >
        <div class="flex h-16 items-center justify-between gap-2 px-4">
          <a routerLink="/" class="min-w-0"><nb-logo [compact]="mini()" /></a>
          <button class="btn-icon hidden size-8 lg:inline-flex" (click)="toggleCollapsed()" [attr.aria-label]="i18n.t('nav.collapse')" [attr.aria-expanded]="!mini()">
            <nb-icon [name]="mini() ? 'chevron-right' : 'chevron-left'" [size]="16" [flip]="true" />
          </button>
        </div>

        <nav class="flex-1 overflow-y-auto px-3 pb-4">
          @for (group of groups(); track group.name) {
            @if (group.name && !mini()) {
              <p class="mt-5 mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{{ group.name }}</p>
            } @else if (group.name) {
              <div class="mx-3 mt-4 mb-2 border-t border-line"></div>
            }
            <ul class="space-y-0.5">
              @for (item of group.links; track item.path) {
                <li>
                  <a
                    [routerLink]="item.path"
                    routerLinkActive="bg-brand-soft! text-brand!"
                    [routerLinkActiveOptions]="{ exact: !!item.exact }"
                    class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface hover:text-fg"
                    [class.justify-center]="mini()"
                    [attr.title]="mini() ? item.label : null"
                    (click)="mobileOpen.set(false)"
                  >
                    <nb-icon [name]="item.icon" [size]="18" />
                    @if (!mini()) {
                      <span class="truncate">{{ item.label }}</span>
                    } @else {
                      <span class="sr-only">{{ item.label }}</span>
                    }
                  </a>
                </li>
              }
            </ul>
          }
        </nav>

        @if (config.demo && !mini()) {
          <div class="m-3 rounded-lg border border-dashed border-line p-3 text-xs">
            <label class="mb-1 block font-medium text-muted" for="role-switch">{{ i18n.t('nav.role') }}</label>
            <select id="role-switch" class="input py-1.5 text-xs" (change)="setRole($any($event.target).value)">
              @for (r of roles; track r) {
                <option [value]="r" [selected]="auth.role() === r">{{ i18n.t($any('roles.' + r)) }}</option>
              }
            </select>
            <button class="mt-2 flex items-center gap-1 text-muted hover:text-fg" (click)="resetDemo()">
              <nb-icon name="refresh" [size]="13" />{{ i18n.t('nav.resetDemo') }}
            </button>
          </div>
        }
        @if (!mini()) {
          <a class="mx-3 mb-3 block rounded-lg bg-brand-soft p-3 text-xs text-brand hover:bg-brand-soft/70" [href]="proUrl" target="_blank" rel="noopener">
            <span class="block font-semibold">{{ i18n.t('pro.title') }}</span>
            <span class="mt-0.5 block text-brand/80">{{ i18n.t('pro.text') }}</span>
          </a>
        }
      </aside>

      @if (mobileOpen()) {
        <div class="fixed inset-0 z-30 bg-black/40 lg:hidden" (click)="mobileOpen.set(false)"></div>
      }

      <div class="flex w-full min-w-0 flex-1 flex-col">
        <!-- Top bar -->
        <header class="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-card px-3 sm:px-4 lg:px-8">
          <button class="btn-icon lg:hidden" (click)="mobileOpen.set(true)" [attr.aria-label]="i18n.t('nav.menu')">
            <nb-icon name="menu" />
          </button>

          <span class="flex-1"></span>

          <a class="btn-ghost hidden px-2.5 text-brand sm:inline-flex" [href]="proUrl" target="_blank" rel="noopener">
            <nb-icon name="sparkles" [size]="17" />{{ i18n.t('pro.cta') }}
          </a>
          <button class="btn-icon" (click)="theme.toggle()" [attr.aria-label]="i18n.t('nav.theme')">
            <nb-icon [name]="theme.dark() ? 'sun' : 'moon'" />
          </button>

          <div class="relative" (click)="$event.stopPropagation()">
            <button class="flex items-center gap-2 rounded-lg p-1 hover:bg-surface" (click)="userMenu.set(!userMenu())" [attr.aria-expanded]="userMenu()" aria-haspopup="menu">
              <span class="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white dark:text-surface">{{ initials() }}</span>
              <span class="hidden text-start md:block">
                <span class="block text-sm leading-tight font-medium">{{ auth.user()?.name }}</span>
                <span class="block text-xs leading-tight text-muted">{{ i18n.t($any('roles.' + auth.role())) }}</span>
              </span>
            </button>
            @if (userMenu()) {
              <div class="menu end-0" role="menu">
                <a class="menu-item" role="menuitem" routerLink="/profile" (click)="userMenu.set(false)"><nb-icon name="user" [size]="16" />{{ i18n.t('nav.profile') }}</a>
                <a class="menu-item" role="menuitem" routerLink="/settings" (click)="userMenu.set(false)"><nb-icon name="settings" [size]="16" />{{ i18n.t('nav.settings') }}</a>
                <div class="my-1 border-t border-line"></div>
                <button class="menu-item" role="menuitem" (click)="signOut()"><nb-icon name="logout" [size]="16" [flip]="true" />{{ i18n.t('nav.signout') }}</button>
              </div>
            }
          </div>
        </header>

        <main id="main" class="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8" tabindex="-1">
          <router-outlet />
        </main>
      </div>
    </div>

  `,
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(I18n);
  protected readonly theme = inject(ThemeService);
  protected readonly config = inject(APP_CONFIG);
  private readonly registry = inject(ResourceRegistry);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly roles: Role[] = ['admin', 'editor', 'viewer'];
  protected readonly collapsed = signal(localStorage.getItem(COLLAPSE_KEY) === '1');
  protected readonly mobileOpen = signal(false);
  protected readonly userMenu = signal(false);
  protected readonly proUrl = PRO_URL;
  /** Collapsing only applies on wide screens; on phones the sidebar is a full drawer. */
  private readonly media = globalThis.matchMedia?.('(min-width: 1024px)');
  private readonly wide = signal(this.media?.matches ?? true);
  protected readonly mini = computed(() => this.collapsed() && this.wide());

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.mobileOpen.set(false));
    this.media?.addEventListener('change', (e) => this.wide.set(e.matches));
  }


  protected readonly asideClass = computed(() => {
    const width = this.mini() ? 'w-[72px]' : 'w-64';
    const slide = this.mobileOpen() ? 'translate-x-0' : '-translate-x-full lg:translate-x-0';
    return `${width} ${slide}`;
  });

  protected readonly groups = computed(() => {
    const t = (k: TranslationKey) => this.i18n.t(k);
    const role = this.auth.role();
    const top: NavLink[] = [{ path: '/', label: t('nav.dashboard'), icon: 'dashboard', exact: true }];
    const byGroup = new Map<string, NavLink[]>();
    for (const r of this.registry.all) {
      if (!can(r, 'list', role)) continue;
      const g = this.i18n.text(r.group ?? '') || t('nav.data');
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g)!.push({ path: `/${r.name}`, label: this.i18n.text(r.label), icon: r.icon ?? 'box' });
    }
    const apps: NavLink[] = APP_PAGES.map((p) => ({ path: p.path, label: t(p.label), icon: p.icon }));
    return [
      { name: '', links: top },
      ...[...byGroup.entries()].map(([name, links]) => ({ name, links })),
      ...(apps.length ? [{ name: t('nav.apps'), links: apps }] : []),
    ];
  });

  protected readonly initials = computed(() =>
    (this.auth.user()?.name ?? '?')
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  protected toggleCollapsed() {
    this.collapsed.update((v) => !v);
    localStorage.setItem(COLLAPSE_KEY, this.collapsed() ? '1' : '0');
  }

  protected setRole(role: Role) {
    this.auth.setRole(role);
    // Leave a page the new role can't see.
    const name = this.router.url.split(/[/?]/)[1];
    const def = this.registry.get(name);
    if (def && !can(def, 'list', role)) void this.router.navigateByUrl('/');
  }

  protected resetDemo() {
    this.config.resetDemo?.();
    this.toast.success(this.i18n.t('nav.resetDone'));
    // Reload the current page so lists refetch.
    const url = this.router.url;
    void this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => this.router.navigateByUrl(url));
  }

  protected signOut() {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
