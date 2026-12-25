import type { Type } from '@angular/core';
import { Route, Routes } from '@angular/router';
import { signedInGuard, signedOutGuard } from './core/guards';
import { resourceRoutes } from './engine/routes';
import { demoRoutes } from './features/demo.routes';
import { AuthLayoutComponent } from './layout/auth-layout.component';
import { ShellComponent } from './layout/shell.component';

/** A signed-out page inside the auth layout. Each one is its own top-level route, so "/" never matches the layout. */
function authPage(path: string, load: () => Promise<Type<unknown>>): Route {
  return { path, component: AuthLayoutComponent, canActivate: [signedOutGuard], children: [{ path: '', loadComponent: load }] };
}

export const routes: Routes = [
  authPage('login', () => import('./features/auth/login.component').then((m) => m.LoginComponent)),
  {
    path: '',
    component: ShellComponent,
    canActivate: [signedInGuard],
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent) },
      ...demoRoutes,
      { path: 'settings', loadComponent: () => import('./features/settings/settings.component').then((m) => m.SettingsComponent) },
      { path: 'profile', loadComponent: () => import('./features/settings/profile.component').then((m) => m.ProfileComponent) },
      {
        path: 'forbidden',
        data: { kind: 'forbidden' },
        loadComponent: () => import('./features/errors/error-page.component').then((m) => m.ErrorPageComponent),
      },
      {
        path: 'not-found',
        data: { kind: 'not-found' },
        loadComponent: () => import('./features/errors/error-page.component').then((m) => m.ErrorPageComponent),
      },
      // Your own pages go above this line. The resource engine catches the rest.
      ...resourceRoutes,
    ],
  },
  { path: '**', redirectTo: 'not-found' },
];
