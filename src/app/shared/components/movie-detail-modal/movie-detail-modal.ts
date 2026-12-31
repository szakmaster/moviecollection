import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { MovieDetail, MovieSummary } from '../../../core/models/movie.model';
import { LibraryService } from '../../../core/services/library.service';
import { MovieModalService } from '../../../core/services/movie-modal.service';
import { TmdbApiService } from '../../../core/services/tmdb-api.service';
import {
  POSTER_FALLBACK,
  formatRating,
  formatRuntime,
  getBackdropUrl,
  getPosterUrl,
  getProfileUrl,
  getReleaseYear,
} from '../../../core/utils/movie-format';

@Component({
  selector: 'app-movie-detail-modal',
  templateUrl: './movie-detail-modal.html',
  styleUrl: './movie-detail-modal.css',
})
export class MovieDetailModal {
  protected readonly modal = inject(MovieModalService);
  protected readonly library = inject(LibraryService);
  private readonly tmdb = inject(TmdbApiService);

  protected readonly detail = signal<MovieDetail | null>(null);
  protected readonly loadingDetail = signal(false);
  protected readonly detailError = signal<string | null>(null);

  protected readonly activeMovie = computed<MovieSummary | null>(
    () => this.detail() ?? this.modal.selectedMovie(),
  );
  protected readonly backdropUrl = computed(() =>
    getBackdropUrl(this.activeMovie()?.backdropPath),
  );
  protected readonly posterUrl = computed(() =>
    getPosterUrl(this.activeMovie()?.posterPath),
  );
  protected readonly year = computed(() => getReleaseYear(this.activeMovie()?.releaseDate));
  protected readonly rating = computed(() => formatRating(this.activeMovie()?.voteAverage));
  protected readonly runtime = computed(() => formatRuntime(this.detail()?.runtime));
  protected readonly inCollection = computed(() => {
    const movie = this.activeMovie();
    return movie ? this.library.isInCollection(movie.tmdbId) : false;
  });
  protected readonly isFavorite = computed(() => {
    const movie = this.activeMovie();
    return movie ? this.library.isFavorite(movie.tmdbId) : false;
  });

  private activeRequestId = 0;

  constructor() {
    effect(() => {
      const selected = this.modal.selectedMovie();
      this.activeRequestId++;
      const requestId = this.activeRequestId;

      if (!selected) {
        this.detail.set(null);
        this.loadingDetail.set(false);
        this.detailError.set(null);
        document.body.style.overflow = '';
        return;
      }

      document.body.style.overflow = 'hidden';
      this.detail.set(null);
      this.detailError.set(null);
      this.loadingDetail.set(true);

      firstValueFrom(this.tmdb.getMovieDetail(selected.tmdbId))
        .then((data) => {
          if (this.activeRequestId === requestId) {
            this.detail.set(data);
          }
        })
        .catch(() => {
          if (this.activeRequestId === requestId) {
            this.detailError.set('Extended details are unavailable right now.');
          }
        })
        .finally(() => {
          if (this.activeRequestId === requestId) {
            this.loadingDetail.set(false);
          }
        });
    });
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.modal.selectedMovie()) {
      this.modal.close();
    }
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.modal.close();
    }
  }

  protected onPosterError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.src !== POSTER_FALLBACK) {
      img.src = POSTER_FALLBACK;
    }
  }

  protected profileUrl(path: string | null): string | null {
    return getProfileUrl(path);
  }

  protected toggleCollection(): void {
    const movie = this.activeMovie();
    if (movie) {
      void this.library.toggleCollection(movie);
    }
  }

  protected toggleFavorite(): void {
    const movie = this.activeMovie();
    if (movie) {
      void this.library.toggleFavorite(movie);
    }
  }
}
