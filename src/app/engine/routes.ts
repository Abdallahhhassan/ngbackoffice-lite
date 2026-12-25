import { inject } from '@angular/core';
import { CanActivateFn, CanDeactivateFn, Router, Routes } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { can, type Action } from './core';
import { ResourceRegistry } from './backoffice';

/** Blocks unknown resources and actions the current role may not do. */
function resourceGuard(action: Action): CanActivateFn {
  return (route) => {
    const registry = inject(ResourceRegistry);
    const auth = inject(AuthService);
    const router = inject(Router);
    const def = registry.get(route.paramMap.get('resource') ?? '');
    if (!def) return router.parseUrl('/not-found');
    if (!can(def, action, auth.role())) return router.parseUrl('/forbidden');
    return true;
  };
}

/** Asks before leaving a form with unsaved changes. */
const unsavedGuard: CanDeactivateFn<{ canLeave(): Promise<boolean> | boolean }> = (c) => c.canLeave();

/**
 * Four routes serve every resource:
 *   /:resource            list
 *   /:resource/new        create
 *   /:resource/:id        detail
 *   /:resource/:id/edit   edit
 * Put them last in your routes so your own pages win.
 */
export const resourceRoutes: Routes = [
  {
    path: ':resource',
    canActivate: [resourceGuard('list')],
    loadComponent: () => import('./ui/resource-list.component').then((m) => m.ResourceListComponent),
  },
  {
    path: ':resource/new',
    canActivate: [resourceGuard('create')],
    canDeactivate: [unsavedGuard],
    loadComponent: () => import('./ui/resource-form.component').then((m) => m.ResourceFormComponent),
  },
  {
    path: ':resource/:id',
    canActivate: [resourceGuard('show')],
    loadComponent: () => import('./ui/resource-show.component').then((m) => m.ResourceShowComponent),
  },
  {
    path: ':resource/:id/edit',
    canActivate: [resourceGuard('edit')],
    canDeactivate: [unsavedGuard],
    loadComponent: () => import('./ui/resource-form.component').then((m) => m.ResourceFormComponent),
  },
];
