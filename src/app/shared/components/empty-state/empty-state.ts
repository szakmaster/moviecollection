import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-empty-state',
  imports: [RouterLink],
  template: `
    <div class="empty-state">
      <div class="icon-wrap" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2.5"></rect>
          <path d="M8 5v14M16 5v14M3 10h5M16 10h5M3 14h5M16 14h5"></path>
        </svg>
      </div>
      <h3>{{ title() }}</h3>
      <p>{{ message() }}</p>
      @if (actionLabel() && actionRoute()) {
        <a class="btn btn-primary" [routerLink]="actionRoute()">{{ actionLabel() }}</a>
      }
    </div>
  `,
  styles: [
    `
      .empty-state {
        text-align: center;
        padding: 4rem 1.5rem;
        border-radius: var(--radius-lg);
        border: 1px dashed var(--border-strong);
        background: rgba(20, 24, 36, 0.55);
      }
      .icon-wrap {
        width: 58px;
        height: 58px;
        margin: 0 auto 1rem;
        border-radius: 16px;
        display: grid;
        place-items: center;
        background: rgba(99, 102, 241, 0.14);
        color: #a5b4fc;
      }
      h3 {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 700;
      }
      p {
        max-width: 420px;
        margin: 0.5rem auto 1.4rem;
        color: var(--text-secondary);
        font-size: 0.94rem;
        line-height: 1.55;
      }
    `,
  ],
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly actionLabel = input<string>();
  readonly actionRoute = input<string>();
}
