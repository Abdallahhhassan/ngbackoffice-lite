/**
 * End-to-end-style tests of the real app (routes, guards, engine pages) running in jsdom.
 * Run with `npm run test:ui`. They use the browser demo store with no delay.
 */
import { provideHttpClient } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { APP_CONFIG } from './app.config.tokens';
import { routes } from './app.routes';
import { AuthService } from './core/auth.service';
import type { Role } from './engine/core';
import { browserProvider } from './engine/providers/browser.provider';
import { provideBackoffice } from './engine/backoffice';
import { PRO_URL } from './pro';
import { RESOURCE_LIST } from './resources';
import { demoSeed } from './resources/demo-data';

const NOW = new Date('2026-12-23T12:00:00Z');

async function setup(opts: { role?: Role | null } = {}) {
  localStorage.clear();
  const store = browserProvider({ resources: RESOURCE_LIST, seed: () => demoSeed(NOW), latency: 0 });
  TestBed.configureTestingModule({
    providers: [
      provideZonelessChangeDetection(),
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideBackoffice({ resources: RESOURCE_LIST, providers: { default: store } }),
      { provide: APP_CONFIG, useValue: { demo: true, currency: 'USD', resetDemo: () => store.reset() } },
    ],
  });
  const auth = TestBed.inject(AuthService);
  if (opts.role !== null) {
    await auth.login('demo@ngbackoffice.dev', 'x');
    if (opts.role) auth.setRole(opts.role);
  }
  const harness = await RouterTestingHarness.create();
  return { harness, store, auth };
}

/** Lets the provider promises resolve and the view update. */
async function settle(harness: RouterTestingHarness, ms = 30) {
  for (let i = 0; i < 3; i++) {
    await new Promise((r) => setTimeout(r, ms));
    await harness.fixture.whenStable();
    harness.detectChanges();
  }
}

function text(el: Element | null) {
  return (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

describe('NgBackoffice Lite', () => {
  it('sends signed-out visitors to sign in', async () => {
    const { harness } = await setup({ role: null });
    await harness.navigateByUrl('/products');
    expect(TestBed.inject(AuthService).signedIn()).toBe(false);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Sign in');
  });

  it('opens the overview with a card per resource', async () => {
    const { harness, store } = await setup();
    await harness.navigateByUrl('/');
    await settle(harness);
    const el = harness.routeNativeElement!;
    expect(text(el)).toContain('Products');
    expect(text(el)).toContain('Customers');
    expect(text(el)).toContain(String(store.all('products').length));
  });

  it('lists products with paging and sorting', async () => {
    const { harness, store } = await setup();
    const total = store.all('products').length;
    await harness.navigateByUrl('/products?size=10');
    await settle(harness);
    const el = harness.routeNativeElement!;
    expect(el.querySelectorAll('tbody tr').length).toBe(10);
    expect(text(el)).toContain(`1–10 of ${total}`);
    const names = store.all('products').map((p) => String(p['name'])).sort((a, b) => a.localeCompare(b));
    expect(text(el.querySelector('tbody tr'))).toContain(names[0]);
  });

  it('filters and searches from the URL', async () => {
    const { harness, store } = await setup();
    const home = store.all('products').filter((p) => p['category'] === 'home').length;
    await harness.navigateByUrl('/products?f.category=home&size=100');
    await settle(harness);
    const rows = harness.routeNativeElement!.querySelectorAll('tbody tr');
    expect(rows.length).toBe(home);
    expect(text(harness.routeNativeElement)).toContain('Category: Home'); // filter chip

    await harness.navigateByUrl('/products?q=yoga');
    await settle(harness);
    expect(harness.routeNativeElement!.querySelectorAll('tbody tr').length).toBe(1);
  });

  it('validates the form, then creates a record', async () => {
    const { harness, store } = await setup();
    const before = store.all('products').length;
    await harness.navigateByUrl('/products/new');
    await settle(harness);
    const el = harness.routeNativeElement!;
    (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
    await settle(harness);
    expect(text(el)).toContain('This field is required.');
    expect(store.all('products').length).toBe(before);

    const set = (label: string, value: string) => {
      const lab = [...el.querySelectorAll('label')].find((l) => text(l).replace('*', '').trim() === label)!;
      const input = el.querySelector(`#${lab.htmlFor}`) as HTMLInputElement | HTMLSelectElement;
      input.value = value;
      input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
    };
    set('Name', 'Test Lamp');
    set('SKU', 'HOM-9999');
    set('Category', 'home');
    set('Price', '12.5');
    set('Stock', '3');
    harness.detectChanges();
    (el.querySelector('button[type=submit]') as HTMLButtonElement).click();
    await settle(harness);
    expect(store.all('products').length).toBe(before + 1);
    expect(store.all('products')[0]).toMatchObject({ name: 'Test Lamp', sku: 'HOM-9999', price: 12.5, stock: 3 });
  });

  it('opens a detail page, and a not-found message for a missing record', async () => {
    const { harness, store } = await setup();
    const c = store.all('customers')[0];
    await harness.navigateByUrl(`/customers/${c.id}`);
    await settle(harness);
    expect(text(harness.routeNativeElement!.querySelector('h1'))).toBe(String(c['name']));
    await harness.navigateByUrl('/customers/999999');
    await settle(harness);
    expect(text(harness.routeNativeElement)).toContain('doesn’t exist');
  });

  it('hides create for viewers and blocks the route', async () => {
    const { harness } = await setup({ role: 'viewer' });
    await harness.navigateByUrl('/products');
    await settle(harness);
    const buttons = [...harness.routeNativeElement!.querySelectorAll('a, button')].map(text);
    expect(buttons).not.toContain('New product');
    await harness.navigateByUrl('/products/new');
    await settle(harness);
    expect(text(harness.routeNativeElement)).toContain('403');
  });

  it('links to NgBackoffice Pro from the layout', async () => {
    const { harness } = await setup();
    await harness.navigateByUrl('/products');
    await settle(harness);
    const links = [...harness.fixture.nativeElement.querySelectorAll('a')].filter((a) => (a as HTMLAnchorElement).href === PRO_URL);
    expect(links.length).toBeGreaterThan(0);
  });
});
