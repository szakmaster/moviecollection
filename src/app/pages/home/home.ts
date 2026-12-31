import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import type { Genre, MovieCategory, MovieSummary } from '../../core/models/movie.model';
import { LibraryService } from '../../core/services/library.service';
import { MovieModalService } from '../../core/services/movie-modal.service';
import { TmdbApiService } from '../../core/services/tmdb-api.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { MovieCard } from '../../shared/components/movie-card/movie-card';
import { SkeletonGrid } from '../../shared/components/skeleton-grid/skeleton-grid';

interface CategoryTab {
  value: MovieCategory;
  label: string;
}

@Component({
  selector: 'app-home',
  imports: [MovieCard, SkeletonGrid, EmptyState],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private readonly tmdb = inject(TmdbApiService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly library = inject(LibraryService);
  protected readonly modal = inject(MovieModalService);

  protected readonly categories: CategoryTab[] = [
    { value: 'popular', label: 'Popular' },
    { value: 'top_rated', label: 'Top Rated' },
  ];

  protected readonly searchInput = signal('');
  protected readonly activeQuery = signal('');
  protected readonly category = signal<MovieCategory>('popular');
  protected readonly selectedGenreId = signal<number | null>(null);
  protected readonly genres = signal<Genre[]>([]);

  protected readonly movies = signal<MovieSummary[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly tmdbNotConfigured = signal(false);

  protected readonly isSearchMode = computed(() => this.activeQuery().trim().length > 0);
  protected readonly heading = computed(() => {
    if (this.isSearchMode()) {
      return `Results for "${this.activeQuery()}"`;
    }
    const label = this.categories.find((c) => c.value === this.category())?.label ?? 'Popular';
    const genre = this.genres().find((g) => g.id === this.selectedGenreId());
    return genre ? `${label} · ${genre.name}` : `${label} Movies`;
  });

  private readonly searchTerms = new Subject<string>();
  private requestCounter = 0;

  constructor() {
    this.searchTerms
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        this.activeQuery.set(term.trim());
        void this.loadMovies();
      });
  }

  ngOnInit(): void {
    void this.bootstrap();
  }

  protected onSearchChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchInput.set(value);
    this.searchTerms.next(value);
  }

  protected clearSearch(): void {
    this.searchInput.set('');
    this.activeQuery.set('');
    void this.loadMovies();
  }

  protected selectCategory(category: MovieCategory): void {
    if (this.category() === category && !this.isSearchMode()) {
      return;
    }
    this.searchInput.set('');
    this.activeQuery.set('');
    this.category.set(category);
    void this.loadMovies();
  }

  protected selectGenre(genreId: number | null): void {
    const next = this.selectedGenreId() === genreId ? null : genreId;
    this.selectedGenreId.set(next);
    void this.loadMovies();
  }

  protected retry(): void {
    void this.bootstrap();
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

  private async bootstrap(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.tmdbNotConfigured.set(false);

    try {
      const health = await firstValueFrom(this.tmdb.getHealth());
      if (!health.tmdbConfigured) {
        this.tmdbNotConfigured.set(true);
        this.movies.set([]);
        this.loading.set(false);
        return;
      }
    } catch {
      this.error.set('Could not reach the backend API server. Make sure the server is running.');
      this.loading.set(false);
      return;
    }

    void this.loadGenres();
    await this.loadMovies();
  }

  private async loadGenres(): Promise<void> {
    try {
      const res = await firstValueFrom(this.tmdb.getGenres());
      this.genres.set(res.genres ?? []);
    } catch {
      // Genre pills are optional; movie loading reports any fatal API errors.
    }
  }

  private async loadMovies(): Promise<void> {
    const requestId = ++this.requestCounter;
    this.loading.set(true);
    this.error.set(null);

    try {
      const query = this.activeQuery().trim();
      const data = query
        ? await firstValueFrom(this.tmdb.searchMovies(query, 1, this.selectedGenreId()))
        : await firstValueFrom(
            this.tmdb.getMovies(this.category(), 1, this.selectedGenreId()),
          );

      if (requestId !== this.requestCounter) {
        return;
      }
      this.tmdbNotConfigured.set(false);
      this.movies.set((data.results ?? []).slice(0, 20));
    } catch (err) {
      if (requestId !== this.requestCounter) {
        return;
      }
      if (err instanceof HttpErrorResponse && err.error?.error === 'TMDB_NOT_CONFIGURED') {
        this.tmdbNotConfigured.set(true);
        this.movies.set([]);
      } else if (err instanceof HttpErrorResponse && err.error?.message) {
        this.error.set(err.error.message);
      } else {
        this.error.set('Failed to load movies from TMDB.');
      }
    } finally {
      if (requestId === this.requestCounter) {
        this.loading.set(false);
      }
    }
  }
}
