import { Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="true">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="toast.kind">
          <span>{{ toast.text }}</span>
          <button type="button" aria-label="Dismiss notification" (click)="toastService.dismiss(toast.id)">×</button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: 1.25rem;
        bottom: 1.25rem;
        z-index: 80;
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
        max-width: min(360px, calc(100vw - 2.5rem));
      }
      .toast {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.72rem 0.95rem;
        border-radius: var(--radius-sm);
        background: #1d2436;
        border: 1px solid var(--border-strong);
        color: var(--text-primary);
        font-size: 0.88rem;
        font-weight: 500;
        box-shadow: 0 14px 30px rgba(0, 0, 0, 0.48);
      }
      .toast.success {
        border-color: rgba(99, 102, 241, 0.55);
      }
      .toast.error {
        border-color: rgba(244, 63, 94, 0.65);
        background: #2b1821;
      }
      button {
        border: 0;
        background: transparent;
        color: var(--text-secondary);
        font-size: 1.15rem;
        line-height: 1;
        cursor: pointer;
        padding: 0;
      }
      button:hover {
        color: var(--text-primary);
      }
    `,
  ],
})
export class ToastContainer {
  protected readonly toastService = inject(ToastService);
}
