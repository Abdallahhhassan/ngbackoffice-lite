import { bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

// Some browsers block localStorage (private windows, sandboxed frames). Fall back to memory
// so the app still runs; settings just don't survive a reload there.
try {
  localStorage.setItem('nb-probe', '1');
  localStorage.removeItem('nb-probe');
} catch {
  const mem = new Map<string, string>();
  const shim: Storage = {
    get length() { return mem.size; },
    clear: () => mem.clear(),
    getItem: (k) => mem.get(k) ?? null,
    key: (i) => [...mem.keys()][i] ?? null,
    removeItem: (k) => void mem.delete(k),
    setItem: (k, v) => void mem.set(k, String(v)),
  };
  Object.defineProperty(window, 'localStorage', { value: shim, configurable: true });
}

bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));
