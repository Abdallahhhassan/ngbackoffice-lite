import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  text: string;
  kind: 'success' | 'error' | 'info';
  /** Optional button, e.g. Undo. */
  action?: { label: string; run: () => void };
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  success(text: string, action?: Toast['action']) {
    this.push(text, 'success', action);
  }
  error(text: string) {
    this.push(text, 'error');
  }
  info(text: string) {
    this.push(text, 'info');
  }

  dismiss(id: number) {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(text: string, kind: Toast['kind'], action?: Toast['action']) {
    const id = this.nextId++;
    this.toasts.update((list) => [...list.slice(-3), { id, text, kind, action }]);
    setTimeout(() => this.dismiss(id), action ? 7000 : 4500);
  }
}
