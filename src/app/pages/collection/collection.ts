import { Component, computed, inject, signal } from '@angular/core';
import type { MovieSummary, SortOption } from '../../core/models/movie.model';
import { LibraryService } from '../../core/services/library.service';
import { MovieModalService } from '../../core/services/movie-modal.service';
import { sortSavedMovies } from '../../core/utils/movie-format';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { MovieCard } from '../../shared/components/movie-card/movie-card';

@Component({
  selector: 'app-collection',
  imports: [MovieCard, EmptyState],
  templateUrl: './collection.html',
  styleUrl: './collection.css',
})
export class Collection {
  protected readonly library = inject(LibraryService);
  protected readonly modal = inject(MovieModalService);

  protected readonly filterText = signal('');
  protected readonly sortBy = signal<SortOption>('recent');

  protected readonly filteredMovies = computed(() => {
    const query = this.filterText().trim().toLowerCase();
    const base = this.library.collection();
    const filtered = query
      ? base.filter(
          (movie) =>
            movie.title.toLowerCase().includes(query) ||
            movie.genres.some((g) => g.toLowerCase().includes(query)),
        )
      : base;
    return sortSavedMovies(filtered, this.sortBy(), 'collection');
  });

  protected onFilterInput(event: Event): void {
    this.filterText.set((event.target as HTMLInputElement).value);
  }

  protected onSortChange(event: Event): void {
    this.sortBy.set((event.target as HTMLSelectElement).value as SortOption);
  }

  protected openMovie(movie: MovieSummary): void {
    this.modal.open(movie);
  }

  protected onToggleCollection(movie: MovieSummary): void {
    void this.library.toggleCollection(movie);
  }

  protected onToggleFavorite(movie: MovieSummary): void {
    void this.library.toggleFavorite(movie);
  }
}
