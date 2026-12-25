import { computed, Injectable, signal } from '@angular/core';
import type { Role } from '../engine/core';

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

const KEY = 'nb-user';

/**
 * Demo sign-in. It accepts any email and keeps the user in localStorage, and lets the
 * demo switch roles so buyers can see permissions at work.
 *
 * To use your real backend, replace login()/logout() with calls to your API and set
 * `user` from the response. Everything else (guards, role checks) keeps working.
 * docs/auth.md shows the NgTeams version.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<CurrentUser | null>(this.restore());
  readonly signedIn = computed(() => this.user() !== null);
  readonly role = computed<Role>(() => this.user()?.role ?? 'viewer');

  async login(email: string, _password: string): Promise<void> {
    const name = email
      .split('@')[0]
      .split(/[._-]/)
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' ');
    this.setUser({ id: 'u-demo', name: name || 'Demo Admin', email, role: 'admin' });
  }

  logout() {
    localStorage.removeItem(KEY);
    this.user.set(null);
  }

  /** Demo only: switch role to see menus, buttons and routes change. */
  setRole(role: Role) {
    const u = this.user();
    if (u) this.setUser({ ...u, role });
  }

  setUser(user: CurrentUser) {
    localStorage.setItem(KEY, JSON.stringify(user));
    this.user.set(user);
  }

  private restore(): CurrentUser | null {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? 'null') as CurrentUser | null;
    } catch {
      return null;
    }
  }
}
