import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-grid',
  template: `
    <div class="movie-grid" aria-busy="true" aria-label="Loading movies">
      @for (item of items(); track item) {
        <div class="skeleton-card">
          <div class="skeleton-poster shimmer"></div>
          <div class="skeleton-body">
            <div class="skeleton-line title shimmer"></div>
            <div class="skeleton-line meta shimmer"></div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .skeleton-card {
        border-radius: var(--radius-md);
        overflow: hidden;
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .skeleton-poster {
        aspect-ratio: 2 / 3;
      }
      .skeleton-body {
        padding: 0.8rem 0.85rem 0.95rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .skeleton-line {
        height: 12px;
        border-radius: 6px;
      }
      .skeleton-line.title {
        width: 82%;
      }
      .skeleton-line.meta {
        width: 45%;
        height: 10px;
      }
    `,
  ],
})
export class SkeletonGrid {
  readonly count = input(12);
  protected readonly items = computed(() => Array.from({ length: this.count() }, (_, i) => i));
}
